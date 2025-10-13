"use strict";

/**
 * Non-destructive migration to populate canonical pair fields and dedupe unordered duplicates.
 * Strategy:
 *  - Add nullable canonicalAId/canonicalBId, reviewed, moderatorId, mergedToId columns if missing
 *  - For each row, calculate canonical pair (lexical order) and set the canonical columns
 *  - Find groups with same canonical pair; if more than one row exists, pick the one with highest score
 *    to keep, and set mergedToId on other rows pointing to kept row (non-destructive)
 *  - Finally, create unique index on canonicalAId + canonicalBId
 */

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add columns if they don't exist
    const table = 'Similarities';
    const cols = await queryInterface.describeTable(table);

    if (!cols.canonicalAId) await queryInterface.addColumn(table, 'canonicalAId', { type: Sequelize.UUID, allowNull: true });
    if (!cols.canonicalBId) await queryInterface.addColumn(table, 'canonicalBId', { type: Sequelize.UUID, allowNull: true });
    if (!cols.reviewed) await queryInterface.addColumn(table, 'reviewed', { type: Sequelize.BOOLEAN, allowNull: true, defaultValue: false });
    if (!cols.moderatorId) await queryInterface.addColumn(table, 'moderatorId', { type: Sequelize.UUID, allowNull: true });
    if (!cols.mergedToId) await queryInterface.addColumn(table, 'mergedToId', { type: Sequelize.INTEGER, allowNull: true });

    // Populate canonical fields
    // Use a raw SQL update to set canonicalAId and canonicalBId based on lexical ordering
    // This works for both Postgres and SQLite
    const sqlSetCanonical = `
      UPDATE "Similarities"
      SET "canonicalAId" = CASE WHEN "contentAId" <= "contentBId" THEN "contentAId" ELSE "contentBId" END,
          "canonicalBId" = CASE WHEN "contentAId" <= "contentBId" THEN "contentBId" ELSE "contentAId" END
      WHERE "canonicalAId" IS NULL OR "canonicalBId" IS NULL
    `;
    await queryInterface.sequelize.query(sqlSetCanonical);

    // Deduplicate: for groups with same canonical pair, keep the row with highest score
    // and set mergedToId on others. This is readonly-safe: we only mark merged rows.
    // Implementation uses a temporary table of canonical groups.
    // Note: for SQLite some advanced SQL features are limited; we implement a JS fall-back if needed.
    try{
      // Attempt Postgres-style dedupe
      const dedupeSql = `
        WITH ranked AS (
          SELECT id, "canonicalAId", "canonicalBId", score,
            ROW_NUMBER() OVER (PARTITION BY "canonicalAId", "canonicalBId" ORDER BY score DESC, id ASC) as rn
          FROM "Similarities"
          WHERE "canonicalAId" IS NOT NULL AND "canonicalBId" IS NOT NULL
        )
        UPDATE "Similarities" s
        SET "mergedToId" = r_keep.id
        FROM (
          SELECT id, "canonicalAId", "canonicalBId", score
          FROM ranked
          WHERE rn = 1
        ) r_keep
        JOIN ranked r ON (r."canonicalAId" = r_keep."canonicalAId" AND r."canonicalBId" = r_keep."canonicalBId")
        WHERE s.id = r.id AND r.rn > 1
      `;
      await queryInterface.sequelize.query(dedupeSql);
    }catch(e){
      // Fallback to JS approach for databases without window functions (e.g., older SQLite)
      const rows = await queryInterface.sequelize.query('SELECT id, "canonicalAId", "canonicalBId", score FROM "Similarities" WHERE "canonicalAId" IS NOT NULL AND "canonicalBId" IS NOT NULL', { type: queryInterface.sequelize.QueryTypes.SELECT });
      const groups = {};
      rows.forEach(r => {
        const key = `${r.canonicalAId}::${r.canonicalBId}`;
        groups[key] = groups[key] || [];
        groups[key].push(r);
      });
      for(const key of Object.keys(groups)){
        const items = groups[key];
        if (items.length <= 1) continue;
        items.sort((x,y) => y.score - x.score || x.id - y.id);
        const keeper = items[0];
        const others = items.slice(1);
        for(const o of others){
          await queryInterface.sequelize.query('UPDATE "Similarities" SET "mergedToId" = :keeper WHERE id = :id', { replacements: { keeper: keeper.id, id: o.id } });
        }
      }
    }

    // Finally, create unique index on canonical pair
    // Postgres reference (Sequelize): await queryInterface.addIndex(table, ['canonicalAId', 'canonicalBId'], { name: 'similarities_canonical_pair_unique_idx', unique: true });
    // For sqlite use a CREATE UNIQUE INDEX IF NOT EXISTS raw statement to avoid "index already exists" errors
    try{
      if (queryInterface.sequelize.getDialect && queryInterface.sequelize.getDialect() === 'sqlite'){
        // SQLite supports IF NOT EXISTS for CREATE INDEX
        await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS similarities_canonical_pair_unique_idx ON "Similarities" ("canonicalAId", "canonicalBId")');
      } else {
        await queryInterface.addIndex(table, ['canonicalAId', 'canonicalBId'], { name: 'similarities_canonical_pair_unique_idx', unique: true });
      }
    }catch(e){
      // If adding the index fails because duplicates remain, surface a helpful message
      console.warn('Could not create unique index on canonical pair automatically; duplicates may remain. Error:', e.message || e);
      // Do not rethrow for sqlite index-exists cases; allow migration to continue
      if (!(queryInterface.sequelize.getDialect && queryInterface.sequelize.getDialect() === 'sqlite')){
        throw e;
      }
    }
  },

  down: async (queryInterface, Sequelize) => {
    const table = 'Similarities';
    try{ await queryInterface.removeIndex(table, 'similarities_canonical_pair_unique_idx'); }catch(e){}
    try{ await queryInterface.removeColumn(table, 'mergedToId'); }catch(e){}
    try{ await queryInterface.removeColumn(table, 'moderatorId'); }catch(e){}
    try{ await queryInterface.removeColumn(table, 'reviewed'); }catch(e){}
    try{ await queryInterface.removeColumn(table, 'canonicalBId'); }catch(e){}
    try{ await queryInterface.removeColumn(table, 'canonicalAId'); }catch(e){}
  }
};

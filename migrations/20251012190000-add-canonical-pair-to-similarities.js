"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add canonical columns (nullable safe) and populate them for existing rows if possible
    await queryInterface.addColumn('Similarities', 'canonicalAId', { type: Sequelize.UUID, allowNull: true });
    await queryInterface.addColumn('Similarities', 'canonicalBId', { type: Sequelize.UUID, allowNull: true });

    // Create unique composite index on canonical pair
    // Postgres reference: await queryInterface.addIndex('Similarities', ['canonicalAId', 'canonicalBId'], { name: 'similarities_canonical_pair_unique_idx', unique: true });
    if (queryInterface.sequelize.getDialect && queryInterface.sequelize.getDialect() === 'sqlite'){
      await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS similarities_canonical_pair_unique_idx ON "Similarities" ("canonicalAId", "canonicalBId")');
    } else {
      await queryInterface.addIndex('Similarities', ['canonicalAId', 'canonicalBId'], { name: 'similarities_canonical_pair_unique_idx', unique: true });
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeIndex('Similarities', 'similarities_canonical_pair_unique_idx');
    await queryInterface.removeColumn('Similarities', 'canonicalBId');
    await queryInterface.removeColumn('Similarities', 'canonicalAId');
  }
};

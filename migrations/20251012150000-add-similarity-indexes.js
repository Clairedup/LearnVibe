"use strict";

/**
 * Add indexes for Similarities table to speed queries and a composite unique index
 * (note: this enforces uniqueness on the ordered pair (contentAId, contentBId)).
 */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Postgres reference: await queryInterface.addIndex('Similarities', ['contentAId'], { name: 'similarities_contentA_idx' });
    // Postgres reference: await queryInterface.addIndex('Similarities', ['contentBId'], { name: 'similarities_contentB_idx' });
    // Postgres reference: await queryInterface.addIndex('Similarities', ['contentAId', 'contentBId'], { name: 'similarities_pair_unique_idx', unique: true });
    if (queryInterface.sequelize.getDialect && queryInterface.sequelize.getDialect() === 'sqlite') {
      await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS similarities_contentA_idx ON "Similarities" ("contentAId")');
      await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS similarities_contentB_idx ON "Similarities" ("contentBId")');
      await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS similarities_pair_unique_idx ON "Similarities" ("contentAId", "contentBId")');
    } else {
      await queryInterface.addIndex('Similarities', ['contentAId'], { name: 'similarities_contentA_idx' });
      await queryInterface.addIndex('Similarities', ['contentBId'], { name: 'similarities_contentB_idx' });
      await queryInterface.addIndex('Similarities', ['contentAId', 'contentBId'], { name: 'similarities_pair_unique_idx', unique: true });
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeIndex('Similarities', 'similarities_pair_unique_idx');
    await queryInterface.removeIndex('Similarities', 'similarities_contentB_idx');
    await queryInterface.removeIndex('Similarities', 'similarities_contentA_idx');
  }
};

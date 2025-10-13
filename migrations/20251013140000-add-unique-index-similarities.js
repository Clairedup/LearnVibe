"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // create a unique index to enforce one row per unordered pair (contentAId, contentBId)
    // Postgres reference: await queryInterface.addIndex('Similarities', ['contentAId', 'contentBId'], { name: 'similarities_contentA_contentB_unique', unique: true });
    if (queryInterface.sequelize.getDialect && queryInterface.sequelize.getDialect() === 'sqlite'){
      await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS similarities_contentA_contentB_unique ON "Similarities" ("contentAId", "contentBId")');
    } else {
      await queryInterface.addIndex('Similarities', ['contentAId', 'contentBId'], { name: 'similarities_contentA_contentB_unique', unique: true });
    }
  },
  down: async (queryInterface, Sequelize) => {
    try{
      if (queryInterface.sequelize.getDialect && queryInterface.sequelize.getDialect() === 'sqlite'){
        await queryInterface.sequelize.query('DROP INDEX IF EXISTS similarities_contentA_contentB_unique');
      } else {
        await queryInterface.removeIndex('Similarities', 'similarities_contentA_contentB_unique');
      }
    }catch(e){/* ignore */}
  }
};

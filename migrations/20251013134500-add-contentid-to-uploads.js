'use strict';

/**
 * Add contentId to Uploads so uploads can reference created Content records.
 * Nullable and uses ON DELETE SET NULL / ON UPDATE CASCADE. For sqlite the
 * FK may be ignored depending on PRAGMA, but the column will be present.
 */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    const table = await queryInterface.describeTable('Uploads');
    if (!table.contentId){
      await queryInterface.addColumn('Uploads', 'contentId', {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Contents',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      });
      // add index for lookups
      try{ await queryInterface.addIndex('Uploads', ['contentId']); }catch(e){}
    }
  },

  down: async (queryInterface, Sequelize) => {
    const table = await queryInterface.describeTable('Uploads');
    if (table.contentId){
      try{ await queryInterface.removeIndex('Uploads', ['contentId']); }catch(e){}
      await queryInterface.removeColumn('Uploads', 'contentId');
    }
  }
};

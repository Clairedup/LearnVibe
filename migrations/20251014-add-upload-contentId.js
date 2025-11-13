"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const tables = await queryInterface.showAllTables();
    if (tables.includes('Uploads')){
      const desc = await queryInterface.describeTable('Uploads');
      if (!desc.contentId){
        await queryInterface.addColumn('Uploads', 'contentId', { type: Sequelize.UUID, allowNull: true });
      }
    }
  },
  down: async (queryInterface, Sequelize) => {
    try{ await queryInterface.removeColumn('Uploads', 'contentId'); }catch(e){}
  }
};

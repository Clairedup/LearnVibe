"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const table = await queryInterface.describeTable('Uploads').catch(()=>null);
    if (table && !table.contentId){
      await queryInterface.addColumn('Uploads', 'contentId', { type: Sequelize.UUID, allowNull: true });
    }
  },
  down: async (queryInterface, Sequelize) => {
    const table = await queryInterface.describeTable('Uploads').catch(()=>null);
    if (table && table.contentId){
      await queryInterface.removeColumn('Uploads', 'contentId');
    }
  }
};

"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const table = 'Contents';
    const tableInfo = await queryInterface.describeTable(table).catch(()=>null);
    if (!tableInfo) return Promise.resolve();
    if (!tableInfo.fileHash){
      return queryInterface.addColumn(table, 'fileHash', { type: Sequelize.STRING, allowNull: true });
    }
  },
  down: async (queryInterface, Sequelize) => {
    // non-destructive: do not remove column in down migration
    return Promise.resolve();
  }
};

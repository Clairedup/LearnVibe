"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('DownloadLinks', 'preGenerated', { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false });
    await queryInterface.addColumn('DownloadLinks', 'generatedPath', { type: Sequelize.STRING, allowNull: true });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('DownloadLinks', 'preGenerated');
    await queryInterface.removeColumn('DownloadLinks', 'generatedPath');
  }
};

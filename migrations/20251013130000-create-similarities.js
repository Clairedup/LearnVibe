"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // create table only if not exists (Sequelize migration systems typically run once)
    await queryInterface.createTable('Similarities', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      contentA: { type: Sequelize.INTEGER, allowNull: false },
      contentB: { type: Sequelize.INTEGER, allowNull: false },
      score: { type: Sequelize.FLOAT, allowNull: false },
      metadata: { type: Sequelize.JSON, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
  },
  down: async (queryInterface, Sequelize) => {
    // reversible: drop the table if it exists
    await queryInterface.dropTable('Similarities');
  }
};

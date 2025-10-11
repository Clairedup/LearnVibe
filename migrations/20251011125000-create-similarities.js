"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('Similarities', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      contentAId: { type: Sequelize.UUID, allowNull: false },
      contentBId: { type: Sequelize.UUID, allowNull: false },
      score: { type: Sequelize.FLOAT, allowNull: false },
      method: { type: Sequelize.STRING, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('Similarities');
  }
};

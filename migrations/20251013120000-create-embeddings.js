"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('Embeddings', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      contentId: { type: Sequelize.INTEGER, allowNull: false, references: { model: 'Contents', key: 'id' }, onDelete: 'CASCADE' },
      vector: { type: Sequelize.JSON, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('Embeddings');
  }
};

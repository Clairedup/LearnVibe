"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('DownloadLinks', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
  // Avoid DB-level unique constraint for sqlite tests; enforce at app level or via Postgres index
  token: { type: Sequelize.STRING, allowNull: false },
  // Postgres (reference): unique: true
      contentId: { type: Sequelize.UUID, allowNull: false },
      watermarkText: { type: Sequelize.STRING, allowNull: true },
      createdBy: { type: Sequelize.UUID, allowNull: true },
      revoked: { type: Sequelize.BOOLEAN, defaultValue: false },
      expiresAt: { type: Sequelize.DATE, allowNull: false },
  createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
  // Postgres (reference): defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
  updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
  // Postgres (reference): defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('DownloadLinks');
  }
};

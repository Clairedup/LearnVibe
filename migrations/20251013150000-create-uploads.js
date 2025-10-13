"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try{
      await queryInterface.describeTable('Uploads');
      // table exists, skip
      return;
    }catch(e){
      // create table
    }
    await queryInterface.createTable('Uploads', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      uploadId: { type: Sequelize.STRING, allowNull: true },
  // Avoid DB-level unique constraint on sqlite for tests; enforce at app-level or create index in Postgres
  key: { type: Sequelize.STRING, allowNull: false },
  // Postgres (reference): unique: true
      userId: { type: Sequelize.STRING, allowNull: true },
      filename: { type: Sequelize.STRING, allowNull: true },
      contentType: { type: Sequelize.STRING, allowNull: true },
      totalSize: { type: Sequelize.BIGINT, allowNull: true },
      status: { type: Sequelize.STRING, allowNull: false, defaultValue: 'pending' },
  // Note: Sequelize.JSON maps to TEXT for sqlite; ensure app reads/writes JSON appropriately
  parts: { type: Sequelize.JSON, allowNull: true },
  createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
  // Postgres (reference): defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
  updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
  // Postgres (reference): defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('Uploads');
  }
};

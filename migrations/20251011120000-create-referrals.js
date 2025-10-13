"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('Referrals', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      code: { type: Sequelize.STRING, allowNull: false, unique: true },
      referrerId: { type: Sequelize.INTEGER, allowNull: false },
      referredEmail: { type: Sequelize.STRING, allowNull: true },
      redeemedById: { type: Sequelize.INTEGER, allowNull: true },
      rewardGiven: { type: Sequelize.BOOLEAN, defaultValue: false },
  createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
  // Postgres (reference): defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
  updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
  // Postgres (reference): defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('Referrals');
  }
};

'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('Payments', {
  id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      userId: { type: Sequelize.UUID, allowNull: false },
      amount: { type: Sequelize.INTEGER, allowNull: false },
      currency: { type: Sequelize.STRING, allowNull: false, defaultValue: 'ZAR' },
      provider: { type: Sequelize.STRING },
      providerPaymentId: { type: Sequelize.STRING },
  // ENUM isn't supported by sqlite; use string with same allowed values
  status: { type: Sequelize.STRING, allowNull: false, defaultValue: 'pending' },
  // Postgres (reference): type: Sequelize.ENUM('pending','succeeded','failed'),
  createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
  // Postgres (reference): defaultValue: Sequelize.literal('NOW()')
  updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
  // Postgres (reference): defaultValue: Sequelize.literal('NOW()')
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('Payments');
  }
};

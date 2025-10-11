'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('Subscriptions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.fn('gen_random_uuid'), primaryKey: true },
      userId: { type: Sequelize.UUID, allowNull: false },
      plan: { type: Sequelize.STRING, allowNull: false },
      status: { type: Sequelize.ENUM('active','past_due','cancelled'), allowNull: false, defaultValue: 'active' },
      startsAt: { type: Sequelize.DATE },
      endsAt: { type: Sequelize.DATE },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('NOW()') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('NOW()') }
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('Subscriptions');
  }
};

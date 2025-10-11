"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Users', 'emailHash', { type: Sequelize.STRING, allowNull: false, unique: true });
    // If email column is not TEXT, alter it to TEXT to hold encrypted payload
    await queryInterface.changeColumn('Users', 'email', { type: Sequelize.TEXT, allowNull: false });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Users', 'emailHash');
  }
};

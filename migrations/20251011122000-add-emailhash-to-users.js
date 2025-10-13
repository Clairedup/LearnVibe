"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
  // For sqlite (tests) avoid adding a DB-level UNIQUE constraint here; enforce uniqueness
  // at the application level or add an index in a Postgres migration if needed.
  await queryInterface.addColumn('Users', 'emailHash', { type: Sequelize.STRING, allowNull: false });
  // Postgres (reference): await queryInterface.addColumn('Users', 'emailHash', { type: Sequelize.STRING, allowNull: false, unique: true });
    // If email column is not TEXT, alter it to TEXT to hold encrypted payload
    await queryInterface.changeColumn('Users', 'email', { type: Sequelize.TEXT, allowNull: false });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Users', 'emailHash');
  }
};

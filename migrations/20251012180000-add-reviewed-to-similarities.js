"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Similarities', 'reviewed', { type: Sequelize.BOOLEAN, allowNull: true, defaultValue: false });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Similarities', 'reviewed');
  }
};

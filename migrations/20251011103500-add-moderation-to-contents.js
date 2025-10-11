'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Contents', 'status', {
      type: Sequelize.ENUM('pending','approved','rejected'),
      allowNull: false,
      defaultValue: 'pending'
    });
    await queryInterface.addColumn('Contents', 'flagged', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Contents', 'flagged');
    await queryInterface.removeColumn('Contents', 'status');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_Contents_status";');
  }
};

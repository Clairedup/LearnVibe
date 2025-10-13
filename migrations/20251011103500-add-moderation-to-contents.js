'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // ENUM not supported by sqlite; use string column with same domain values
    await queryInterface.addColumn('Contents', 'status', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'pending'
      // Postgres (reference): type: Sequelize.ENUM('pending','approved','rejected')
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
    // Postgres cleanup (reference): await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_Contents_status";');
  }
};

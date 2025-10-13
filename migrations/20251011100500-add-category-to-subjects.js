'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Subjects', 'category', {
  // ENUM isn't supported by sqlite; use a string with a default value for cross-dialect compatibility
  type: Sequelize.STRING,
  // Postgres (reference): type: Sequelize.ENUM('Foundation','Intermediate','Senior'),
      allowNull: false,
      defaultValue: 'Foundation'
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Subjects', 'category');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_Subjects_category";');
  }
};

'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Subjects', 'category', {
      type: Sequelize.ENUM('Foundation','Intermediate','Senior'),
      allowNull: false,
      defaultValue: 'Foundation'
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Subjects', 'category');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_Subjects_category";');
  }
};

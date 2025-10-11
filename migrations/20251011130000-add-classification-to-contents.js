'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Contents', 'difficulty', { type: Sequelize.STRING, allowNull: true });
    await queryInterface.addColumn('Contents', 'tags', { type: Sequelize.JSON, allowNull: true });
    await queryInterface.addColumn('Contents', 'detectedSubject', { type: Sequelize.STRING, allowNull: true });
    await queryInterface.addColumn('Contents', 'detectedSubjectConfidence', { type: Sequelize.FLOAT, allowNull: true });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Contents', 'difficulty');
    await queryInterface.removeColumn('Contents', 'tags');
    await queryInterface.removeColumn('Contents', 'detectedSubject');
    await queryInterface.removeColumn('Contents', 'detectedSubjectConfidence');
  }
};

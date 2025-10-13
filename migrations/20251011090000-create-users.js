'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('Users', {
      id: {
        type: Sequelize.UUID,
        // Use Sequelize.UUIDV4 so Sequelize can generate UUIDs cross-dialect
        defaultValue: Sequelize.UUIDV4,
        // Postgres (reference): defaultValue: Sequelize.literal('gen_random_uuid()'),
        allowNull: false,
        primaryKey: true
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      email: {
        type: Sequelize.STRING,
        allowNull: false,
        // For sqlite tests avoid enforcing DB-level unique constraints here; enforce at app level
        // Postgres (reference): unique: true
      },
      password: {
        type: Sequelize.STRING,
        allowNull: false
      },
      role: {
        // ENUM isn't supported by sqlite; use a string with a default value for cross-dialect compatibility
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'student'
        // Postgres (reference): type: Sequelize.ENUM('admin','teacher','student'),
        // Postgres (reference): defaultValue: 'student'
      },
      verified: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
        // Postgres (reference): defaultValue: Sequelize.literal('NOW()')
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
        // Postgres (reference): defaultValue: Sequelize.literal('NOW()')
      }
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('Users');
    // Postgres cleanup (reference): await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_Users_role";');
  }
};

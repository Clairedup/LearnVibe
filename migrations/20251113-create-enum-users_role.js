'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;
    // Create enum type if missing, then alter the column to that type
    await queryInterface.sequelize.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_users_role') THEN CREATE TYPE enum_users_role AS ENUM ('student','tutor','admin'); END IF; END $$;");
    // alter column only if exists
    const colCheck = `SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='role'`;
    const found = await queryInterface.sequelize.query(colCheck, { type: queryInterface.sequelize.QueryTypes.SELECT });
    if (found && found.length > 0){
      await queryInterface.sequelize.query("ALTER TABLE users ALTER COLUMN role TYPE enum_users_role USING role::text::enum_users_role; ALTER TABLE users ALTER COLUMN role SET DEFAULT 'student';");
    }
  },
  down: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;
    // revert column to text and drop the enum type if no longer used
    const colCheck = `SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='role'`;
    const found = await queryInterface.sequelize.query(colCheck, { type: queryInterface.sequelize.QueryTypes.SELECT });
    if (found && found.length > 0){
      await queryInterface.sequelize.query("ALTER TABLE users ALTER COLUMN role TYPE text USING role::text; ALTER TABLE users ALTER COLUMN role SET DEFAULT 'student';");
    }
    // drop type if exists and not used (best-effort)
    await queryInterface.sequelize.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_users_role') THEN DROP TYPE enum_users_role; END IF; END $$;");
  }
};

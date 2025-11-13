'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;
    await queryInterface.sequelize.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_contents_moderation') THEN CREATE TYPE enum_contents_moderation AS ENUM ('pending','approved','rejected'); END IF; END $$;");
    const checkCol = `SELECT 1 FROM information_schema.columns WHERE table_name='contents' AND column_name='moderation'`;
    const found = await queryInterface.sequelize.query(checkCol, { type: queryInterface.sequelize.QueryTypes.SELECT });
    if (found && found.length > 0){
      await queryInterface.sequelize.query("ALTER TABLE contents ALTER COLUMN moderation TYPE enum_contents_moderation USING moderation::text::enum_contents_moderation;");
    }
  },
  down: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;
    const checkCol = `SELECT 1 FROM information_schema.columns WHERE table_name='contents' AND column_name='moderation'`;
    const found = await queryInterface.sequelize.query(checkCol, { type: queryInterface.sequelize.QueryTypes.SELECT });
    if (found && found.length > 0){
      await queryInterface.sequelize.query("ALTER TABLE contents ALTER COLUMN moderation TYPE text USING moderation::text;");
    }
    await queryInterface.sequelize.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_contents_moderation') THEN DROP TYPE enum_contents_moderation; END IF; END $$;");
  }
};

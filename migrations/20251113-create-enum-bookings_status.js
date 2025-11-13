'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;
    await queryInterface.sequelize.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_bookings_status') THEN CREATE TYPE enum_bookings_status AS ENUM ('pending','confirmed','completed','cancelled'); END IF; END $$;");
    const checkStatus = `SELECT 1 FROM information_schema.columns WHERE table_name='bookings' AND column_name='status'`;
    const foundStatus = await queryInterface.sequelize.query(checkStatus, { type: queryInterface.sequelize.QueryTypes.SELECT });
    if (foundStatus && foundStatus.length > 0){
      await queryInterface.sequelize.query("ALTER TABLE bookings ALTER COLUMN status TYPE enum_bookings_status USING status::text::enum_bookings_status; ALTER TABLE bookings ALTER COLUMN status SET DEFAULT 'confirmed';");
    }
  },
  down: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;
    const checkStatus = `SELECT 1 FROM information_schema.columns WHERE table_name='bookings' AND column_name='status'`;
    const foundStatus = await queryInterface.sequelize.query(checkStatus, { type: queryInterface.sequelize.QueryTypes.SELECT });
    if (foundStatus && foundStatus.length > 0){
      await queryInterface.sequelize.query("ALTER TABLE bookings ALTER COLUMN status TYPE text USING status::text; ALTER TABLE bookings ALTER COLUMN status SET DEFAULT 'confirmed';");
    }
    await queryInterface.sequelize.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_bookings_status') THEN DROP TYPE enum_bookings_status; END IF; END $$;");
  }
};

'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;
    await queryInterface.sequelize.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_payments_type') THEN CREATE TYPE enum_payments_type AS ENUM ('booking','resource'); END IF; END $$;");
    await queryInterface.sequelize.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_payments_status') THEN CREATE TYPE enum_payments_status AS ENUM ('pending','completed','failed'); END IF; END $$;");
    // Alter columns if present
    const checkType = `SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='type'`;
    const foundType = await queryInterface.sequelize.query(checkType, { type: queryInterface.sequelize.QueryTypes.SELECT });
    if (foundType && foundType.length > 0){
      await queryInterface.sequelize.query("ALTER TABLE payments ALTER COLUMN type TYPE enum_payments_type USING type::text::enum_payments_type; ALTER TABLE payments ALTER COLUMN type SET DEFAULT 'booking';");
    }
    const checkStatus = `SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='status'`;
    const foundStatus = await queryInterface.sequelize.query(checkStatus, { type: queryInterface.sequelize.QueryTypes.SELECT });
    if (foundStatus && foundStatus.length > 0){
      await queryInterface.sequelize.query("ALTER TABLE payments ALTER COLUMN status TYPE enum_payments_status USING status::text::enum_payments_status; ALTER TABLE payments ALTER COLUMN status SET DEFAULT 'pending';");
    }
  },
  down: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;
    // revert columns to text and drop types
    const checkType = `SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='type'`;
    const foundType = await queryInterface.sequelize.query(checkType, { type: queryInterface.sequelize.QueryTypes.SELECT });
    if (foundType && foundType.length > 0){
      await queryInterface.sequelize.query("ALTER TABLE payments ALTER COLUMN type TYPE text USING type::text; ALTER TABLE payments ALTER COLUMN type SET DEFAULT 'booking';");
    }
    const checkStatus = `SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='status'`;
    const foundStatus = await queryInterface.sequelize.query(checkStatus, { type: queryInterface.sequelize.QueryTypes.SELECT });
    if (foundStatus && foundStatus.length > 0){
      await queryInterface.sequelize.query("ALTER TABLE payments ALTER COLUMN status TYPE text USING status::text; ALTER TABLE payments ALTER COLUMN status SET DEFAULT 'pending';");
    }
    await queryInterface.sequelize.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_payments_type') THEN DROP TYPE enum_payments_type; END IF; END $$;");
    await queryInterface.sequelize.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_payments_status') THEN DROP TYPE enum_payments_status; END IF; END $$;");
  }
};

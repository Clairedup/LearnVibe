'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Only run on Postgres
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;

    // Ensure pgcrypto is available for gen_random_uuid()
    await queryInterface.sequelize.query('CREATE EXTENSION IF NOT EXISTS pgcrypto;');

    // Helper that runs a DO block only if a table/column exists
    const runIfColumn = async (table, column, sql) => {
      const check = `SELECT 1 FROM information_schema.columns WHERE table_name='${table}' AND column_name='${column}'`;
      const res = await queryInterface.sequelize.query(check, { type: queryInterface.sequelize.QueryTypes.SELECT });
      if (res && res.length > 0){
        await queryInterface.sequelize.query(sql);
      }
    };

    // Set gen_random_uuid() as default for common id columns if present
    const tablesWithId = [ 'users','schools','subjects','enrollments','enrollment_subjects','contents','teacher_subjects','content_assignments','progress','subscriptions','payments','commissions','transactions','payouts','chatmessages','notifications','downloadlinks','files_flagged_logs','phases','grades','availability','bookings','purchases','resources' ];
    for (const t of tablesWithId){
      await runIfColumn(t, 'id', `ALTER TABLE "${t}" ALTER COLUMN id SET DEFAULT gen_random_uuid();`);
    }

    // Create ENUM types if they do not exist and alter columns to use them
    // Users.role
    await queryInterface.sequelize.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_users_role') THEN CREATE TYPE enum_users_role AS ENUM ('student','tutor','admin'); END IF; END $$;");
    await runIfColumn('users','role', `ALTER TABLE users ALTER COLUMN role TYPE enum_users_role USING role::text::enum_users_role; ALTER TABLE users ALTER COLUMN role SET DEFAULT 'student';`);

    // Payments.type and payments.status
    await queryInterface.sequelize.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_payments_type') THEN CREATE TYPE enum_payments_type AS ENUM ('booking','resource'); END IF; END $$;");
    await queryInterface.sequelize.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_payments_status') THEN CREATE TYPE enum_payments_status AS ENUM ('pending','completed','failed'); END IF; END $$;");
    await runIfColumn('payments','type', `ALTER TABLE payments ALTER COLUMN type TYPE enum_payments_type USING type::text::enum_payments_type; ALTER TABLE payments ALTER COLUMN type SET DEFAULT 'booking';`);
    await runIfColumn('payments','status', `ALTER TABLE payments ALTER COLUMN status TYPE enum_payments_status USING status::text::enum_payments_status; ALTER TABLE payments ALTER COLUMN status SET DEFAULT 'pending';`);

    // Bookings.status
    await queryInterface.sequelize.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_bookings_status') THEN CREATE TYPE enum_bookings_status AS ENUM ('pending','confirmed','completed','cancelled'); END IF; END $$;");
    await runIfColumn('bookings','status', `ALTER TABLE bookings ALTER COLUMN status TYPE enum_bookings_status USING status::text::enum_bookings_status; ALTER TABLE bookings ALTER COLUMN status SET DEFAULT 'confirmed';`);

    // Other enums referenced in migrations: contents.moderation, support tickets, payouts, etc.
    // Add a few common ones used by the schema; these are safe no-ops if values already present
    await queryInterface.sequelize.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_contents_moderation') THEN CREATE TYPE enum_contents_moderation AS ENUM ('pending','approved','rejected'); END IF; END $$;");
    await runIfColumn('contents','moderation', `ALTER TABLE contents ALTER COLUMN moderation TYPE enum_contents_moderation USING moderation::text::enum_contents_moderation;`);

    // Ensure payments table has numeric type for amounts (no-op if already numeric)
    await runIfColumn('payments','total_amount', `ALTER TABLE payments ALTER COLUMN total_amount TYPE numeric;`);
  },

  down: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;

    // Do not remove defaults or types in down migration to avoid data loss; keep migration idempotent.
    return;
  }
};

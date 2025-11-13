'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;
    // list of tables to set id default; non-destructive: only sets default
    const tables = ['users','schools','subjects','enrollments','enrollment_subjects','contents','teacher_subjects','content_assignments','progress','subscriptions','payments','commissions','transactions','payouts','chatmessages','notifications','downloadlinks','files_flagged_logs','phases','grades','availabilities','bookings','purchases','resources'];
    for (const t of tables){
      // Only attempt if id column exists
      const colCheck = `SELECT 1 FROM information_schema.columns WHERE table_name='${t}' AND column_name='id'`;
      const found = await queryInterface.sequelize.query(colCheck, { type: queryInterface.sequelize.QueryTypes.SELECT });
      if (found && found.length > 0){
        await queryInterface.sequelize.query(`ALTER TABLE "${t}" ALTER COLUMN id SET DEFAULT gen_random_uuid();`);
      }
    }
  },
  down: async (queryInterface, Sequelize) => {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect !== 'postgres') return;
    const tables = ['users','schools','subjects','enrollments','enrollment_subjects','contents','teacher_subjects','content_assignments','progress','subscriptions','payments','commissions','transactions','payouts','chatmessages','notifications','downloadlinks','files_flagged_logs','phases','grades','availabilities','bookings','purchases','resources'];
    for (const t of tables){
      const colCheck = `SELECT 1 FROM information_schema.columns WHERE table_name='${t}' AND column_name='id'`;
      const found = await queryInterface.sequelize.query(colCheck, { type: queryInterface.sequelize.QueryTypes.SELECT });
      if (found && found.length > 0){
        // Remove default; leave existing UUIDs intact
        await queryInterface.sequelize.query(`ALTER TABLE "${t}" ALTER COLUMN id DROP DEFAULT;`);
      }
    }
  }
};

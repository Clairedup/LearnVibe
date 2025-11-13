const path = require('path');
const fs = require('fs');

async function run(){
  try{
    const models = require('../models');
    const sequelize = models.sequelize;
    const QueryTypes = require('sequelize').QueryTypes;
    const queryInterface = sequelize.getQueryInterface();

    // Load migration
    const migrationPath = path.join(__dirname, '..', 'migrations', '20251014-create-files-flagged-logs.js');
    if (!fs.existsSync(migrationPath)){
      console.error('Migration file not found:', migrationPath);
      process.exit(1);
    }
    const migration = require(migrationPath);

    console.log('Running migration up:', migrationPath);
    if (typeof migration.up === 'function'){
      await migration.up(queryInterface, require('sequelize'));
      console.log('Migration up executed successfully.');
    } else {
      console.error('Migration has no up() function');
      process.exit(1);
    }

    // Verify tables exist
    const tables = await queryInterface.showAllTables();
    const normalize = (t) => String(t).toLowerCase();
    const has = (name) => tables.map(normalize).includes(name.toLowerCase());

    const need = ['Files','FlaggedUploads','UploadLogs'];
    const missingTables = need.filter(n => !has(n));
    if (missingTables.length === 0) console.log('All expected tables exist:', need.join(', '));
    else console.error('Missing tables:', missingTables.join(', '));

    // Verify Users columns
    let usersDesc = {};
    try{ usersDesc = await queryInterface.describeTable('Users'); }catch(e){
      // some dialects may return different casing
      try{ usersDesc = await queryInterface.describeTable('users'); }catch(e2){ usersDesc = null; }
    }

    if (!usersDesc){
      console.error('Users table not found to verify columns.');
      process.exit(1);
    }

    const cols = Object.keys(usersDesc);
    const suspended = cols.includes('suspended');
    const tos = cols.includes('tosAcceptedAt') || cols.includes('tosacceptedat') || cols.includes('tos_accepted_at');

    if (suspended && tos) console.log('Users table has suspended and tosAcceptedAt columns.');
    else console.error('Users table missing columns:', suspended ? '' : 'suspended', tos ? '' : 'tosAcceptedAt');

    if (missingTables.length === 0 && suspended && tos){
      console.log('MIGRATION VERIFY: SUCCESS');
      process.exit(0);
    } else {
      console.error('MIGRATION VERIFY: FAILED - manual intervention required');
      process.exit(2);
    }

  }catch(e){
    console.error('Migration/verify script failed:', e && e.stack || e);
    process.exit(3);
  }
}

run();

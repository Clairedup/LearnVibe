const path = require('path');
const fs = require('fs');

async function run(){
  try{
    const models = require('../models');
    const sequelize = models.sequelize;
    const queryInterface = sequelize.getQueryInterface();
    const SequelizeLib = require('sequelize');

    const migrationsDir = path.join(__dirname, '..', 'migrations');
    const files = fs.readdirSync(migrationsDir).filter(f => f.slice(-3) === '.js').sort();
    console.log('Found', files.length, 'migration files');

    for (const f of files){
      const full = path.join(migrationsDir, f);
      try{
        const m = require(full);
        if (m && typeof m.up === 'function'){
          console.log('Running migration up:', f);
          await m.up(queryInterface, SequelizeLib);
        } else {
          console.log('Skipping (no up):', f);
        }
      }catch(e){
        console.error('Migration', f, 'failed:', e && e.message || e);
        // continue to next migration
      }
    }

    // Verify tables
    const tables = await queryInterface.showAllTables();
    console.log('Tables in DB:', tables.join(', '));

    const need = ['Files','FlaggedUploads','UploadLogs'];
    const missing = need.filter(n => !tables.map(t=>String(t).toLowerCase()).includes(n.toLowerCase()));
    if (missing.length) console.warn('Missing expected tables:', missing.join(', ')); else console.log('All expected tables present:', need.join(', '));

    // Verify Users columns
    let usersDesc = null;
    try{ usersDesc = await queryInterface.describeTable('Users'); }catch(e){ try{ usersDesc = await queryInterface.describeTable('users'); }catch(e2){ usersDesc = null; } }
    if (!usersDesc) console.error('Users table not found'); else {
      const cols = Object.keys(usersDesc);
      const suspended = cols.includes('suspended');
      const tos = cols.includes('tosAcceptedAt') || cols.includes('tosacceptedat') || cols.includes('tos_accepted_at');
      console.log('Users columns include suspended?', suspended, 'tosAcceptedAt?', tos);
    }

    console.log('Done running migrations');
    process.exit(0);
  }catch(e){ console.error('run-all-migrations failed', e && e.stack || e); process.exit(2); }
}

run();
run();

// Script to run selected migrations against the minimal SQLite DB used by learnvibe-minimal.
// It loads the project's Sequelize instance (which defaults to learnvibe-minimal/data/learnvibe.sqlite)
// and calls each migration's up() function in order.
const path = require('path');
process.env.DB_STORAGE = path.join(__dirname, '..', 'learnvibe-minimal', 'data', 'learnvibe.sqlite');
// ensure test env uses sqlite config if any
process.env.NODE_ENV = process.env.NODE_ENV || 'test';

const sequelize = require('../learnvibe-minimal/backend/db');
const Sequelize = require('sequelize');
const queryInterface = sequelize.getQueryInterface();

async function run(){
  console.log('Connecting to minimal DB at', process.env.DB_STORAGE);
  await sequelize.authenticate();
  const migrations = [
    require('../migrations/20251111-create-phases-grades-subjects'),
    require('../migrations/20251111-alter-resources-add-metadata'),
    require('../migrations/20251111-create-availability-booking-payment'),
    require('../migrations/20251111-alter-payments-add-resource-fields')
  ];
  for (const m of migrations){
    if (m && typeof m.up === 'function'){
      console.log('Applying migration', m.name || 'anonymous');
      try{
        await m.up(queryInterface, Sequelize);
        console.log('Applied');
      }catch(e){
        console.error('Migration failed', e && e.message);
      }
    }
  }
  console.log('Finished migrations. Performing sequelize.sync() to ensure models match.');
  await sequelize.sync();
  await sequelize.close();
  console.log('Done');
}

run().catch(e => { console.error('Run failed', e); process.exit(1); });

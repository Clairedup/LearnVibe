const { Sequelize } = require('sequelize');
const path = require('path');

async function main(){
  const storage = path.join(__dirname, '..', 'data', 'learnvibe.sqlite');
  const sequelize = new Sequelize({ dialect: 'sqlite', storage, logging: false });
  const qi = sequelize.getQueryInterface();

  console.log('Connecting to minimal DB at', storage);
  try{
    await sequelize.authenticate();
  }catch(e){ console.error('Failed to connect:', e); process.exit(1); }

  // Helper to try both lowercase and PascalCase table names
  const tableExists = async (names) => {
    for (const n of names) {
      try{ await qi.describeTable(n); return n; }catch(e){}
    }
    return null;
  };

  try{
    // Users / users
    const usersTable = await tableExists(['Users','users']);
    if (usersTable){
      const desc = await qi.describeTable(usersTable);
      if (!('migrated_at' in desc)){
        console.log(`Adding migrated_at to ${usersTable}`);
        await qi.addColumn(usersTable, 'migrated_at', { type: Sequelize.DATE, allowNull: true });
      }else{
        console.log(`${usersTable}.migrated_at already exists, skipping.`);
      }
    }else console.warn('No Users table found, skipping users.migrated_at');

    // Subjects
    const subjectsTable = await tableExists(['Subjects','subjects']);
    if (subjectsTable){
      const desc = await qi.describeTable(subjectsTable);
      if (!('tutor_id' in desc)){
        console.log(`Adding tutor_id to ${subjectsTable}`);
        await qi.addColumn(subjectsTable, 'tutor_id', { type: Sequelize.UUID, allowNull: true });
        // try to add FK to Users if Users table exists
        if (usersTable){
          try{
            await qi.addConstraint(subjectsTable, {
              fields: ['tutor_id'], type: 'foreign key', name: 'subjects_tutor_id_fkey', references: { table: usersTable, field: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE'
            });
            console.log('Added FK subjects.tutor_id ->', usersTable);
          }catch(e){ console.warn('Could not add FK for subjects.tutor_id:', e.message || e); }
        }
      }else{
        console.log(`${subjectsTable}.tutor_id already exists, skipping.`);
      }
    }else console.warn('No Subjects table found, skipping subjects.tutor_id');

    // Resources
    const resourcesTable = await tableExists(['Resources','resources']);
    if (resourcesTable){
      const desc = await qi.describeTable(resourcesTable);
      if (!('subject_id' in desc)){
        console.log(`Adding subject_id to ${resourcesTable}`);
        await qi.addColumn(resourcesTable, 'subject_id', { type: Sequelize.UUID, allowNull: true });
        // add FK to subjects if present
        if (subjectsTable){
          try{
            await qi.addConstraint(resourcesTable, { fields: ['subject_id'], type: 'foreign key', name: 'resources_subject_id_fkey', references: { table: subjectsTable, field: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' });
            console.log('Added FK resources.subject_id ->', subjectsTable);
          }catch(e){ console.warn('Could not add FK for resources.subject_id:', e.message || e); }
        }
      }else{
        console.log(`${resourcesTable}.subject_id already exists, skipping.`);
      }

      // ensure resources.tutor_id FK exists (if tutor_id column exists)
      if ('tutor_id' in desc){
        try{
          await qi.addConstraint(resourcesTable, { fields: ['tutor_id'], type: 'foreign key', name: 'resources_tutor_id_fkey', references: { table: usersTable || 'Users', field: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' });
          console.log('Ensured FK resources.tutor_id -> users');
        }catch(e){ /* ignore if exists */ }
      }
    }else{
      console.warn('No Resources table found, skipping resources.subject_id/tutor_id FK');
    }

    // Final describe for verification
    if (usersTable){ console.log('Users columns:', Object.keys(await qi.describeTable(usersTable))); }
    if (subjectsTable){ console.log('Subjects columns:', Object.keys(await qi.describeTable(subjectsTable))); }
    if (resourcesTable){ console.log('Resources columns:', Object.keys(await qi.describeTable(resourcesTable))); }

    console.log('Minimal DB migration applied (non-destructive).');
  }catch(e){ console.error('Migration runner failed:', e); process.exitCode = 1; }
  finally{ await sequelize.close(); }
}

if (require.main === module) main();

module.exports = main;

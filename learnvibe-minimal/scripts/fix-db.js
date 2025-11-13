const sqlite3 = require('sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, '..', 'data', 'learnvibe.sqlite');
console.log('Opening', dbPath);
const db = new sqlite3.Database(dbPath);
db.serialize(()=>{
  db.run("DROP TABLE IF EXISTS users_backup", function(err){
    if (err) { console.error('drop users_backup failed', err); process.exit(1); }
    console.log('dropped users_backup (if existed)');
  });
  db.run("DROP TABLE IF EXISTS subjects_backup", function(err){ if (err) console.error('drop subjects_backup failed', err); else console.log('dropped subjects_backup (if existed)'); });
});
db.close(()=>console.log('done'));

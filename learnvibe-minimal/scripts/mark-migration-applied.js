const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'learnvibe.sqlite');
const migrationName = '20251108123000-add-migrated-tutor-subject-columns.js';
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run("CREATE TABLE IF NOT EXISTS SequelizeMeta (name TEXT PRIMARY KEY)", (err) => {
    if (err) return console.error('create SequelizeMeta err', err.message);
    db.get('SELECT name FROM SequelizeMeta WHERE name = ?', [migrationName], (err2, row) => {
      if (err2) return console.error('select err', err2.message);
      if (row) {
        console.log('Migration already recorded in SequelizeMeta:', migrationName);
        db.close();
        return;
      }
      db.run('INSERT INTO SequelizeMeta(name) VALUES(?)', [migrationName], function(insErr){
        if (insErr) return console.error('insert err', insErr.message);
        console.log('Inserted migration into SequelizeMeta:', migrationName);
        db.close();
      });
    });
  });
});

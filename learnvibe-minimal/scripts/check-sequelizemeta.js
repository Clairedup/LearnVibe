const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'learnvibe.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  console.log('DB path:', dbPath);
  db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, rows) => {
    if (err) return console.error('list tables err', err.message);
    console.log('tables:', rows.map(r => r.name));
    db.all("SELECT name FROM sqlite_master WHERE type='table' AND name='SequelizeMeta'", (e, rr) => {
      if (e) return console.error('check table err', e.message);
      if (!rr || rr.length === 0) {
        console.log('SequelizeMeta table: not found');
        db.close();
        return;
      }
      db.all('SELECT * FROM SequelizeMeta ORDER BY name', (err2, metaRows) => {
        if (err2) { console.error('SequelizeMeta read error', err2.message); }
        else console.log('SequelizeMeta rows:', metaRows);
        db.close();
      });
    });
  });
});

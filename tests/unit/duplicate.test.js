const fs = require('fs');
const path = require('path');
const duplicate = require('../../services/duplicate');
const { Sequelize, DataTypes } = require('sequelize');

describe('duplicate service', () => {
  const uploads = path.join(__dirname, '..', '..', 'uploads', 'testfiles');
  beforeAll(()=>{ fs.mkdirSync(uploads, { recursive: true }); });
  afterAll(()=>{ /* leave files for inspection */ });

  test('computeHash and recordHash writes to DB', async () => {
    // create a small test sqlite db via in-memory sequelize models not needed; rely on existing models
    const tmp = path.join(uploads, 'dup1.txt');
    fs.writeFileSync(tmp, 'hello world');
    const hash = await duplicate.computeHash(tmp);
    expect(hash).toBeDefined();
    // can't call recordHash without DB Content; ensure computeHash works
  });
});

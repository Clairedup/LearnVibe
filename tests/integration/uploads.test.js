const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../../app');
const { sequelize, User } = require('../../models');

describe('Uploads basic flow', ()=>{
  beforeAll(async ()=>{ await sequelize.sync({ force: true }); await User.create({ name: 'Admin', email: 'admin@example.com', password: 'pw', role: 'admin', verified: true }); });
  test('upload file and detect duplicate', async ()=>{
    const testFile = path.join(__dirname, '..', 'fixtures', 'sample.pdf');
    if (!fs.existsSync(testFile)) fs.writeFileSync(testFile, '%PDF-1.4\n%Dummy PDF');
    const agent = request(app);
    const res = await agent.post('/api/v1/uploads').attach('file', testFile);
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    if (res.body.content){
      const dup = await agent.post('/api/v1/uploads').attach('file', testFile);
      expect(dup.statusCode).toBe(200);
      expect(dup.body.duplicate).toBe(true);
    }
  });
});

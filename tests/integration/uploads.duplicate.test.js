const request = require('supertest');
const app = require('../../app');
const { Content, Upload, sequelize } = require('../../models');
const fs = require('fs');
const path = require('path');

describe('uploads duplicate handling', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });
  afterAll(async () => { await sequelize.close(); });

  test('completing an upload that matches existing content links to it', async () => {
    // create an existing file on disk and content with hash
    const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    const filename = 'dupfile.txt';
    const filePath = path.join(uploadsDir, filename);
    fs.writeFileSync(filePath, 'duplicate content');

    const existing = await Content.create({ title: 'existing', filename, link: `/uploads/${filename}`, fileType: 'text/plain', subjectId: '00000000-0000-0000-0000-000000000000' });
    // record hash
    const duplicate = require('../../services/duplicate');
    await duplicate.recordHash(existing.id, filePath);

    // create upload record pointing to same key
    await Upload.create({ uploadId: null, key: filename, userId: '1', filename, contentType: 'text/plain', totalSize: fs.statSync(filePath).size, status: 'presigned' });

    // simulate PUT to local path
    const res = await request(app).put(`/uploads/${filename}`).set('Accept', 'application/json').send('duplicate content');
    expect(res.status).toBe(200);

    // allow async background processing to run
    await new Promise(r => setTimeout(r, 200));

    const up = await Upload.findOne({ where: { key: filename } });
    expect(up.status).toBe('completed');
    expect(up.contentId).toBe(String(existing.id));
  });
});

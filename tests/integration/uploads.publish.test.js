const request = require('supertest');
const app = require('../../app');
const { Upload, Content, sequelize } = require('../../models');
const fs = require('fs');
const path = require('path');

jest.mock('../../jobs/publishWatermark');
const publish = require('../../jobs/publishWatermark');

describe('uploads publish watermark', () => {
  beforeAll(async () => { await sequelize.sync({ force: true }); });
  afterAll(async () => { await sequelize.close(); });

  test('creating new content triggers publish', async () => {
    const filename = 'newfile.txt';
    const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    // ensure no existing content
    await Content.destroy({ where: {} });
    const up = await Upload.create({ uploadId: null, key: filename, userId: '1', filename, contentType: 'text/plain', totalSize: 10, status: 'presigned' });

    publish.publish.mockResolvedValue({ queued: false });

    const res = await request(app).put(`/uploads/${filename}`).set('Accept', 'application/json').send('hello world');
    expect(res.status).toBe(200);
    await new Promise(r => setTimeout(r, 200));

    // publish should have been called
    expect(publish.publish).toHaveBeenCalled();
  });
});

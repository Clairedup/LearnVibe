const request = require('supertest');
const app = require('../../app');
const { Upload, Content, sequelize } = require('../../models');
const fs = require('fs');
const path = require('path');

jest.mock('../../jobs/publishWatermark');
const publish = require('../../jobs/publishWatermark');

describe('multipart upload duplicate handling', () => {
  beforeAll(async () => { await sequelize.sync({ force: true }); });
  afterAll(async () => { await sequelize.close(); });

  test('completing multipart upload that matches existing content links to it and does not publish', async () => {
    // prepare uploads/multipart/<uploadId>/<part>
    const uploadId = `local-test-${Date.now()}`;
    const partDir = path.join(__dirname, '..', '..', 'uploads', 'multipart', uploadId);
    fs.mkdirSync(partDir, { recursive: true });
    // two parts that when concatenated equals 'hello-dup'
    fs.writeFileSync(path.join(partDir, '1'), Buffer.from('hello-'));
    fs.writeFileSync(path.join(partDir, '2'), Buffer.from('dup'));

    // assembled file path
    const assembledPath = path.join(__dirname, '..', '..', 'uploads', `multipart-test-file.txt`);
    // write assembled file to compute hash for existing content
    fs.mkdirSync(path.dirname(assembledPath), { recursive: true });
    fs.writeFileSync(assembledPath, Buffer.from('hello-dup'));

    // create existing content and record its hash
    const existing = await Content.create({ title: 'existing', filename: 'multipart-test-file.txt', link: `/uploads/multipart-test-file.txt`, fileType: 'text/plain', subjectId: '00000000-0000-0000-0000-000000000000' });
    const duplicate = require('../../services/duplicate');
    await duplicate.recordHash(existing.id, assembledPath);

    // create upload record
    const key = `multipart-test-file.txt`;
    await Upload.create({ uploadId, key, userId: '1', filename: key, contentType: 'text/plain', totalSize: 9, status: 'initiated', parts: [] });

    publish.publish.mockClear();

    // call complete endpoint
    const res = await request(app).post(`/uploads/multipart/${uploadId}/complete`).send({ key, parts: [{ partNumber: 1 }, { partNumber: 2 }] });
    expect(res.status).toBe(200);

    // allow background to run
    await new Promise(r => setTimeout(r, 200));

    const up = await Upload.findOne({ where: { uploadId } });
    expect(up.status).toBe('completed');
    expect(up.contentId).toBe(String(existing.id));
    // publisher should not have been called since duplicate
    expect(publish.publish).not.toHaveBeenCalled();
  });

  test('completing multipart upload that is new creates content and publishes', async () => {
    const uploadId = `local-test-${Date.now()}-new`;
    const partDir = path.join(__dirname, '..', '..', 'uploads', 'multipart', uploadId);
    fs.mkdirSync(partDir, { recursive: true });
    fs.writeFileSync(path.join(partDir, '1'), Buffer.from('new-'));
    fs.writeFileSync(path.join(partDir, '2'), Buffer.from('file'));

    const key = `multipart-newfile.txt`;
    await Upload.create({ uploadId, key, userId: '1', filename: key, contentType: 'text/plain', totalSize: 8, status: 'initiated', parts: [] });

    publish.publish.mockResolvedValue({ queued: false });
    publish.publish.mockClear();

    const res = await request(app).post(`/uploads/multipart/${uploadId}/complete`).send({ key, parts: [{ partNumber: 1 }, { partNumber: 2 }] });
    expect(res.status).toBe(200);

    await new Promise(r => setTimeout(r, 200));

    const up = await Upload.findOne({ where: { uploadId } });
    expect(up.status).toBe('completed');
    expect(up.contentId).toBeTruthy();
    expect(publish.publish).toHaveBeenCalled();
  });
});

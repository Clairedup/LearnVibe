const request = require('supertest');
const app = require('../../app');
const { Upload, User, sequelize } = require('../../models');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';

describe('multipart abort endpoint', () => {
  beforeAll(async () => { await sequelize.sync({ force: true }); });
  afterAll(async () => { await sequelize.close(); });

  test('owner can abort and parts dir is removed and upload marked aborted', async () => {
    const user = await User.create({ name: 'Owner', email: 'owner@example.com', password: 'pw', role: 'teacher', verified: true });
    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '1h' });

    const uploadId = `abort-test-${Date.now()}`;
    const partDir = path.join(__dirname, '..', '..', 'uploads', 'multipart', uploadId);
    fs.mkdirSync(partDir, { recursive: true });
    fs.writeFileSync(path.join(partDir, '1'), 'part1');

    await Upload.create({ uploadId, key: 'abortfile.txt', userId: String(user.id), filename: 'abortfile.txt', contentType: 'text/plain', totalSize: 5, status: 'initiated', parts: [] });

    const res = await request(app).post(`/uploads/multipart/${uploadId}/abort`).set('Authorization', `Bearer ${token}`).send();
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);

    // parts dir should be removed
    expect(fs.existsSync(partDir)).toBe(false);

    const up = await Upload.findOne({ where: { uploadId } });
    expect(up.status).toBe('aborted');
  });

  test('non-owner cannot abort (403)', async () => {
    const owner = await User.create({ name: 'Owner2', email: 'owner2@example.com', password: 'pw', role: 'teacher', verified: true });
    const other = await User.create({ name: 'Other', email: 'other@example.com', password: 'pw', role: 'teacher', verified: true });
    const otherToken = jwt.sign({ id: other.id, role: other.role }, JWT_SECRET, { expiresIn: '1h' });

    const uploadId = `abort-test-${Date.now()}-2`;
    const partDir = path.join(__dirname, '..', '..', 'uploads', 'multipart', uploadId);
    fs.mkdirSync(partDir, { recursive: true });
    fs.writeFileSync(path.join(partDir, '1'), 'part1');

    await Upload.create({ uploadId, key: 'abortfile2.txt', userId: String(owner.id), filename: 'abortfile2.txt', contentType: 'text/plain', totalSize: 5, status: 'initiated', parts: [] });

    const res = await request(app).post(`/uploads/multipart/${uploadId}/abort`).set('Authorization', `Bearer ${otherToken}`).send();
    expect(res.status).toBe(403);

    // parts dir should still exist
    expect(fs.existsSync(partDir)).toBe(true);
  });

  test('admin can abort any upload', async () => {
    const owner = await User.create({ name: 'Owner3', email: 'owner3@example.com', password: 'pw', role: 'teacher', verified: true });
    const admin = await User.create({ name: 'Admin', email: 'admin2@example.com', password: 'pw', role: 'admin', verified: true });
    const adminToken = jwt.sign({ id: admin.id, role: admin.role }, JWT_SECRET, { expiresIn: '1h' });

    const uploadId = `abort-test-${Date.now()}-3`;
    const partDir = path.join(__dirname, '..', '..', 'uploads', 'multipart', uploadId);
    fs.mkdirSync(partDir, { recursive: true });
    fs.writeFileSync(path.join(partDir, '1'), 'part1');

    await Upload.create({ uploadId, key: 'abortfile3.txt', userId: String(owner.id), filename: 'abortfile3.txt', contentType: 'text/plain', totalSize: 5, status: 'initiated', parts: [] });

    const res = await request(app).post(`/uploads/multipart/${uploadId}/abort`).set('Authorization', `Bearer ${adminToken}`).send();
    expect(res.status).toBe(200);
    expect(fs.existsSync(partDir)).toBe(false);
  });
});

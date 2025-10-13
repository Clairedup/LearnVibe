'use strict';

const request = require('supertest');
const app = require('../../app');
const { sequelize, User, Content, DownloadLink } = require('../../models');
const jwt = require('jsonwebtoken');
const path = require('path');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Signed download links', () => {
  let adminToken, teacherToken, studentToken;
  let admin, teacher, student;

  beforeEach(async () => {
    // reset DB state for isolation
    await sequelize.sync({ force: true });

    admin = await User.create({ name: 'Admin', email: 'admin@example.com', password: 'pw', role: 'admin', verified: true });
    teacher = await User.create({ name: 'Teacher', email: 'teacher@example.com', password: 'pw', role: 'teacher', verified: true });
    student = await User.create({ name: 'Student', email: 'student@example.com', password: 'pw', role: 'student', verified: true });

    adminToken = jwt.sign({ id: admin.id, role: admin.role }, JWT_SECRET, { expiresIn: '1h' });
    teacherToken = jwt.sign({ id: teacher.id, role: teacher.role }, JWT_SECRET, { expiresIn: '1h' });
    studentToken = jwt.sign({ id: student.id, role: student.role }, JWT_SECRET, { expiresIn: '1h' });
  });

  test('successful download via valid token (watermark visible)', async () => {
    // teacher uploads a sample PDF
    const filePath = path.join(__dirname, '..', 'fixtures', 'sample.pdf');
    const uploadRes = await request(app)
      .post('/content/upload')
      .set('Authorization', `Bearer ${teacherToken}`)
      .field('title', 'Signed PDF')
      .attach('file', filePath);

    expect([201, 409]).toContain(uploadRes.statusCode);
    const contentId = uploadRes.statusCode === 201 ? uploadRes.body.id : (uploadRes.body.existing && uploadRes.body.existing.id);
    expect(contentId).toBeDefined();

    // admin creates a download link
    const createRes = await request(app)
      .post('/admin/download-links')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ contentId, hours: 24, watermarkText: 'signed@example.com' });
    expect(createRes.statusCode).toBe(201);
    const tokenPath = createRes.body && createRes.body.link;
    expect(tokenPath).toBeDefined();
    // extract the token from the returned path
    const m = tokenPath.match(/download-signed\/(.+)$/);
    expect(m).not.toBeNull();
    const token = m[1];

    // fetch via signed URL as anonymous (no auth) - should stream watermarked PDF
    const dlRes = await request(app)
      .get(`/content/download-signed/${token}`)
      .set('Accept', 'application/pdf');

    expect(dlRes.statusCode).toBe(200);
    expect(dlRes.headers['content-type']).toMatch(/application\/pdf/);
    // PDF files start with %PDF-
    expect(dlRes.body).toBeDefined();
    const bodyStr = dlRes.body.toString('utf8');
    expect(bodyStr.indexOf('%PDF-')).toBeGreaterThanOrEqual(0);
    // watermark text should appear somewhere in PDF bytes (pdf-lib embeds text)
    expect(bodyStr.includes('signed@example.com') || bodyStr.includes('signed@example')).toBeTruthy();
  }, 20000);

  test('revoked token returns 403', async () => {
    // create content directly
    const content = await Content.create({ title: 'For revoke', link: '/uploads/sample.pdf' });

    // create a link via model so we can easily revoke
    const token = require('crypto').randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    const dl = await DownloadLink.create({ token, contentId: content.id, expiresAt, createdBy: admin.id });

    // revoke via admin endpoint
    const revokeRes = await request(app)
      .post(`/admin/download-links/${dl.id}/revoke`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(revokeRes.statusCode).toBe(200);

    // try to download
    const dlRes = await request(app).get(`/content/download-signed/${token}`);
    expect(dlRes.statusCode).toBe(403);
  });

  test('expired token returns 410', async () => {
    const content = await Content.create({ title: 'Expired', link: '/uploads/sample.pdf' });
    const token = require('crypto').randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() - 1000); // already expired
    await DownloadLink.create({ token, contentId: content.id, expiresAt, createdBy: admin.id });

    const dlRes = await request(app).get(`/content/download-signed/${token}`);
    expect(dlRes.statusCode).toBe(410);
  });

  test('missing token returns 404', async () => {
    const dlRes = await request(app).get(`/content/download-signed/this-token-does-not-exist`);
    expect(dlRes.statusCode).toBe(404);
  });
});

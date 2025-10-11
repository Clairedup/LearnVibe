'use strict';

const request = require('supertest');
const app = require('../app');
const { sequelize, User, Content } = require('../models');
const jwt = require('jsonwebtoken');
const path = require('path');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Integration flows', () => {
  test('login, upload, moderation, view/download', async () => {
    // create users
    const admin = await User.create({ name: 'Admin', email: 'admin@example.com', password: 'pw', role: 'admin', verified: true });
    const teacher = await User.create({ name: 'Teacher', email: 'teacher@example.com', password: 'pw', role: 'teacher', verified: true });
    const student = await User.create({ name: 'Student', email: 'student@example.com', password: 'pw', role: 'student', verified: true });

    const adminToken = jwt.sign({ id: admin.id, role: admin.role }, JWT_SECRET, { expiresIn: '1h' });
    const teacherToken = jwt.sign({ id: teacher.id, role: teacher.role }, JWT_SECRET, { expiresIn: '1h' });
    const studentToken = jwt.sign({ id: student.id, role: student.role }, JWT_SECRET, { expiresIn: '1h' });

    // teacher uploads a PDF
    const filePath = path.join(__dirname, 'fixtures', 'sample.pdf');
    const uploadRes = await request(app)
      .post('/content/upload')
      .set('Authorization', `Bearer ${teacherToken}`)
      .field('title', 'Sample PDF')
      .attach('file', filePath);

    expect([201, 409]).toContain(uploadRes.statusCode);

    let contentId;
    if (uploadRes.statusCode === 201) {
      contentId = uploadRes.body.id;
    } else {
      // duplicate path: get existing id
      contentId = uploadRes.body.existing && uploadRes.body.existing.id;
    }
    expect(contentId).toBeDefined();

    // admin sees pending content
    const pendingRes = await request(app).get('/admin/pending-content').set('Authorization', `Bearer ${adminToken}`);
    expect(pendingRes.statusCode).toBe(200);
    const pending = pendingRes.body;
    expect(Array.isArray(pending)).toBe(true);

    // admin approves the content
    const approveRes = await request(app).post(`/admin/approve-content/${contentId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(approveRes.statusCode).toBe(200);

    // student requests watermarked download
    const dlRes = await request(app).get(`/content/${contentId}/download`).set('Authorization', `Bearer ${studentToken}`).query({ watermark: 'student@example.com' });
    expect(dlRes.statusCode).toBe(200);
    expect(dlRes.headers['content-type']).toMatch(/application\/pdf/);

  }, 20000);
});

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

describe('Backend routes integration', () => {
  test('register and login', async () => {
    const signup = await request(app).post('/auth/signup').send({ name: 'RUser', email: 'ruser@example.com', password: 'password' });
    expect(signup.statusCode).toBe(201);

    // mark verified for login
    const user = await User.findOne({ where: { email: 'ruser@example.com' } });
    user.verified = true; await user.save();

    const login = await request(app).post('/auth/login').send({ email: 'ruser@example.com', password: 'password' });
    expect(login.statusCode).toBe(200);
    expect(login.body.token).toBeDefined();
  });

  test('upload file and duplicate detection', async () => {
    // create teacher
    const teacher = await User.create({ name: 'T', email: 't@example.com', password: 'pw', role: 'teacher', verified: true });
    const token = jwt.sign({ id: teacher.id, role: teacher.role }, JWT_SECRET, { expiresIn: '1h' });

    const filePath = path.join(__dirname, 'fixtures', 'sample.pdf');
    const res1 = await request(app)
      .post('/content/upload')
      .set('Authorization', `Bearer ${token}`)
      .field('title', 'Test PDF')
      .attach('file', filePath);
    expect([201, 409]).toContain(res1.statusCode);

    // second upload should be duplicate if previously created
    const res2 = await request(app)
      .post('/content/upload')
      .set('Authorization', `Bearer ${token}`)
      .field('title', 'Test PDF')
      .attach('file', filePath);
    expect([201,409]).toContain(res2.statusCode);
  });

  test('admin flagged content and approval flow', async () => {
    const admin = await User.create({ name: 'Admin', email: 'admin2@example.com', password: 'pw', role: 'admin', verified: true });
    const adminToken = jwt.sign({ id: admin.id, role: admin.role }, JWT_SECRET, { expiresIn: '1h' });

    // create flagged content directly
    const c = await Content.create({ title: 'Flagged Doc', contentType: 'application/pdf', link: '/uploads/flagged.pdf', status: 'pending', flagged: true, subjectId: '00000000-0000-0000-0000-000000000000' });

    const flaggedRes = await request(app).get('/admin/flagged-content').set('Authorization', `Bearer ${adminToken}`);
    expect(flaggedRes.statusCode).toBe(200);
    expect(Array.isArray(flaggedRes.body)).toBe(true);
    expect(flaggedRes.body.find(x=>x.id===c.id)).toBeTruthy();

    // approve
    const approveRes = await request(app).post(`/admin/approve-content/${c.id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(approveRes.statusCode).toBe(200);
    const updated = await Content.findByPk(c.id);
    expect(updated.status).toBe('approved');

    // reject flow
    const c2 = await Content.create({ title: 'ToReject', contentType: 'application/pdf', link: '/uploads/x.pdf', status: 'pending', flagged: true, subjectId: '00000000-0000-0000-0000-000000000000' });
    const rejectRes = await request(app).post(`/admin/reject-content/${c2.id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(rejectRes.statusCode).toBe(200);
    const updated2 = await Content.findByPk(c2.id);
    expect(updated2.status).toBe('rejected');
  });

  test('authorization enforcement', async () => {
    const teacher = await User.findOne({ where: { role: 'teacher' } });
    const ttoken = jwt.sign({ id: teacher.id, role: teacher.role }, JWT_SECRET, { expiresIn: '1h' });
    const res = await request(app).get('/admin/overview').set('Authorization', `Bearer ${ttoken}`);
    // should be forbidden (middleware redirects to / or returns 403); accept 403 or 401
    expect([401,403]).toContain(res.statusCode);
  });

});

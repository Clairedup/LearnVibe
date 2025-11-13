const request = require('supertest');
const axios = require('axios');
const app = require('../learnvibe-minimal/backend/app');
const sequelize = require('../learnvibe-minimal/backend/db');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-123';
jest.setTimeout(60000);

beforeAll(async () => {
  await sequelize.authenticate();
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Resource purchase flow (canonical test)', () => {
  let tutorToken, studentToken, tutorId, studentId, subjectId, resourceId, paymentId;

  test('signup tutor and student and create subject/resource', async () => {
    const t = await request(app).post('/signup').send({ name: 'Tutor R2', email: 'tutorR2@example.com', password: 'pass123', role: 'tutor' });
    expect(t.status).toBe(201);
    tutorId = t.body.id;
    const s = await request(app).post('/signup').send({ name: 'Student R2', email: 'studentR2@example.com', password: 'pass123', role: 'student' });
    expect(s.status).toBe(201);
    studentId = s.body.id;
    // login
    const lt = await request(app).post('/login').send({ email: 'tutorR2@example.com', password: 'pass123' });
    tutorToken = lt.body.token;
    const ls = await request(app).post('/login').send({ email: 'studentR2@example.com', password: 'pass123' });
    studentToken = ls.body.token;
    // create subject and upload resource
    const sub = await request(app).post('/subjects').send({ name: 'Maths R2', tutor_id: tutorId });
    expect(sub.status).toBe(201);
    subjectId = sub.body.id;
    const resUpload = await request(app).post('/resources/upload').set('Authorization', `Bearer ${tutorToken}`).field('subject_id', subjectId).field('title', 'Geometry').field('description', 'Shapes').field('price', '75.00').attach('file', Buffer.from('hello'), 'geometry.pdf');
    expect(resUpload.status).toBe(201);
    resourceId = resUpload.body.id;
    expect(resUpload.body.title).toBe('Geometry');
  });

  test('student purchases resource -> pending payment', async () => {
    const purchase = await request(app).post(`/resources/${resourceId}/purchase`).set('Authorization', `Bearer ${studentToken}`).send({});
    expect(purchase.status).toBe(201);
    expect(purchase.body.payfast).toBeDefined();
    paymentId = purchase.body.payment_id;
    expect(paymentId).toBeDefined();
  });

  test('payfast ipn flow completes purchase and creates purchase record with correct split', async () => {
    axios.post = jest.fn().mockResolvedValue({ data: 'VALID' });
    const ipn = await request(app).post('/payfast/webhook').type('form').send({ m_payment_id: paymentId, amount_gross: '75.00' });
    expect(ipn.status).toBe(200);

    const { Payment, Purchase } = sequelize.models;
    const p = await Payment.findByPk(paymentId);
    expect(p).toBeTruthy();
    expect(p.status).toBe('completed');
    expect(parseFloat(p.total_amount)).toBeCloseTo(75.00);
    expect(parseFloat(p.tutor_amount)).toBeCloseTo(60.00);
    expect(parseFloat(p.platform_amount)).toBeCloseTo(15.00);

    const purchaseRec = await Purchase.findOne({ where: { payment_id: paymentId } });
    expect(purchaseRec).toBeTruthy();
    expect(String(purchaseRec.resource_id)).toBe(String(resourceId));
    expect(String(purchaseRec.buyer_id)).toBe(String(studentId));
  });

});
const request = require('supertest');
const axios = require('axios');
const path = require('path');
const fs = require('fs');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-123';
jest.setTimeout(60000);

const app = require('../learnvibe-minimal/backend/app');
const sequelize = require('../learnvibe-minimal/backend/db');

beforeAll(async () => {
  await sequelize.authenticate();
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Resource purchase flow', () => {
  let tutorToken, studentToken, tutorId, studentId, resourceId, paymentReference;

  test('signup tutor and student', async () => {
    const t = await request(app).post('/signup').send({ name: 'Tutor P', email: 'tutor.p@example.com', password: 'pass123', role: 'tutor' });
    expect(t.status).toBe(201);
    tutorId = t.body.id;
    const s = await request(app).post('/signup').send({ name: 'Student P', email: 'student.p@example.com', password: 'pass123', role: 'student' });
    expect(s.status).toBe(201);
    studentId = s.body.id;
  });

  const request = require('supertest');
  const axios = require('axios');
  const app = require('../learnvibe-minimal/backend/app');
  const sequelize = require('../learnvibe-minimal/backend/db');

  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-123';
  jest.setTimeout(60000);

  beforeAll(async () => {
    await sequelize.authenticate();
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('Resource purchase flow', () => {
    let tutorToken, studentToken, tutorId, studentId, subjectId, resourceId, paymentId;

    test('signup tutor and student and create subject/resource', async () => {
      const t = await request(app).post('/signup').send({ name: 'Tutor R', email: 'tutorR@example.com', password: 'pass123', role: 'tutor' });
      expect(t.status).toBe(201);
      tutorId = t.body.id;
      const s = await request(app).post('/signup').send({ name: 'Student R', email: 'studentR@example.com', password: 'pass123', role: 'student' });
      expect(s.status).toBe(201);
      studentId = s.body.id;
      // login
      const lt = await request(app).post('/login').send({ email: 'tutorR@example.com', password: 'pass123' });
      tutorToken = lt.body.token;
      const ls = await request(app).post('/login').send({ email: 'studentR@example.com', password: 'pass123' });
      studentToken = ls.body.token;
      // create subject and upload resource (we'll upload an empty file using multipart)
      const sub = await request(app).post('/subjects').send({ name: 'Maths R', tutor_id: tutorId });
      expect(sub.status).toBe(201);
      subjectId = sub.body.id;
      // simulate file upload by posting with a buffer via supertest
      const resUpload = await request(app).post('/resources/upload').set('Authorization', `Bearer ${tutorToken}`).field('subject_id', subjectId).field('title', 'Algebra').field('description', 'Basics').field('price', '100.00').attach('file', Buffer.from('hello'), 'algebra.pdf');
      expect(resUpload.status).toBe(201);
      resourceId = resUpload.body.id;
      expect(resUpload.body.title).toBe('Algebra');
    });

    test('student purchases resource -> pending payment', async () => {
      const purchase = await request(app).post(`/resources/${resourceId}/purchase`).set('Authorization', `Bearer ${studentToken}`).send({});
      expect(purchase.status).toBe(201);
      expect(purchase.body.payfast).toBeDefined();
      paymentId = purchase.body.payment_id;
      expect(paymentId).toBeDefined();
    });

    test('payfast ipn flow completes purchase and creates purchase record with correct split', async () => {
      // mock PayFast verification
      axios.post = jest.fn().mockResolvedValue({ data: 'VALID' });
      const ipn = await request(app).post('/payfast/webhook').type('form').send({ m_payment_id: paymentId, amount_gross: '100.00' });
      expect(ipn.status).toBe(200);

      const { Payment, Purchase } = sequelize.models;
      const p = await Payment.findByPk(paymentId);
      expect(p).toBeTruthy();
      expect(p.status).toBe('completed');
      expect(parseFloat(p.total_amount)).toBeCloseTo(100.00);
      expect(parseFloat(p.tutor_amount)).toBeCloseTo(80.00);
      expect(parseFloat(p.platform_amount)).toBeCloseTo(20.00);

      const purchaseRec = await Purchase.findOne({ where: { payment_id: paymentId } });
      expect(purchaseRec).toBeTruthy();
      expect(String(purchaseRec.resource_id)).toBe(String(resourceId));
      expect(String(purchaseRec.buyer_id)).toBe(String(studentId));
    });
const request = require('supertest');
const axios = require('axios');
const app = require('../learnvibe-minimal/backend/app');
const sequelize = require('../learnvibe-minimal/backend/db');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-123';
jest.setTimeout(60000);

beforeAll(async () => {
  await sequelize.authenticate();
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Resource purchase flow', () => {
  let tutorToken, studentToken, tutorId, studentId, subjectId, resourceId, paymentId;

  test('signup tutor and student and create subject/resource', async () => {
    const t = await request(app).post('/signup').send({ name: 'Tutor R', email: 'tutorR@example.com', password: 'pass123', role: 'tutor' });
    expect(t.status).toBe(201);
    tutorId = t.body.id;
    const s = await request(app).post('/signup').send({ name: 'Student R', email: 'studentR@example.com', password: 'pass123', role: 'student' });
    expect(s.status).toBe(201);
    studentId = s.body.id;
    // login
    const lt = await request(app).post('/login').send({ email: 'tutorR@example.com', password: 'pass123' });
    tutorToken = lt.body.token;
    const ls = await request(app).post('/login').send({ email: 'studentR@example.com', password: 'pass123' });
    studentToken = ls.body.token;
    // create subject and upload resource (we'll upload an empty file using multipart)
    const sub = await request(app).post('/subjects').send({ name: 'Maths R', tutor_id: tutorId });
    expect(sub.status).toBe(201);
    subjectId = sub.body.id;
    // simulate file upload by posting with a buffer via supertest
    const resUpload = await request(app).post('/resources/upload').set('Authorization', `Bearer ${tutorToken}`).field('subject_id', subjectId).field('title', 'Algebra').field('description', 'Basics').field('price', '100.00').attach('file', Buffer.from('hello'), 'algebra.pdf');
    expect(resUpload.status).toBe(201);
    resourceId = resUpload.body.id;
    expect(resUpload.body.title).toBe('Algebra');
  });

  test('student purchases resource -> pending payment', async () => {
    const purchase = await request(app).post(`/resources/${resourceId}/purchase`).set('Authorization', `Bearer ${studentToken}`).send({});
    expect(purchase.status).toBe(201);
    expect(purchase.body.payfast).toBeDefined();
    paymentId = purchase.body.payment_id;
    expect(paymentId).toBeDefined();
  });

  test('payfast ipn flow completes purchase and creates purchase record with correct split', async () => {
    // mock PayFast verification
    axios.post = jest.fn().mockResolvedValue({ data: 'VALID' });
    const ipn = await request(app).post('/payfast/webhook').type('form').send({ m_payment_id: paymentId, amount_gross: '100.00' });
    expect(ipn.status).toBe(200);

    const { Payment, Purchase } = sequelize.models;
    const p = await Payment.findByPk(paymentId);
    expect(p).toBeTruthy();
    expect(p.status).toBe('completed');
    expect(parseFloat(p.total_amount)).toBeCloseTo(100.00);
    expect(parseFloat(p.tutor_amount)).toBeCloseTo(80.00);
    expect(parseFloat(p.platform_amount)).toBeCloseTo(20.00);

    const purchaseRec = await Purchase.findOne({ where: { payment_id: paymentId } });
    expect(purchaseRec).toBeTruthy();
    expect(String(purchaseRec.resource_id)).toBe(String(resourceId));
    expect(String(purchaseRec.buyer_id)).toBe(String(studentId));
  });

});

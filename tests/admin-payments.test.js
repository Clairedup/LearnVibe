process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-123';
jest.setTimeout(60000);

const request = require('supertest');
const axios = require('axios');
const app = require('../learnvibe-minimal/backend/app');
const sequelize = require('../learnvibe-minimal/backend/db');

beforeAll(async () => {
  await sequelize.authenticate();
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Admin payments reporting', () => {
  let adminToken, tutorToken, studentToken, tutorId, studentId, phaseId, gradeId, resourceId, paymentId;

  test('setup users, phase/grade, subject and resource', async () => {
    const { User, Phase, Grade } = sequelize.models;
    // create admin directly
  // create admin directly (password hash value not used for token creation in tests)
  const admin = await User.create({ name: 'Admin', email: 'admin@example.test', password_hash: 'adminhash', role: 'admin' });
    const jwt = require('jsonwebtoken');
    adminToken = jwt.sign({ sub: admin.id, role: 'admin', email: admin.email }, process.env.JWT_SECRET, { expiresIn: '7d' });

    // create tutor and student via API so routes are exercised
    const t = await request(app).post('/signup').send({ name: 'TutorZ', email: 'tutorz@example.test', password: 'pass123', role: 'tutor' }).expect(201);
    tutorId = t.body.id;
    const s = await request(app).post('/signup').send({ name: 'StudentZ', email: 'studentz@example.test', password: 'pass123', role: 'student' }).expect(201);
    studentId = s.body.id;
    const lt = await request(app).post('/login').send({ email: 'tutorz@example.test', password: 'pass123' }).expect(200);
    tutorToken = lt.body.token;
    const ls = await request(app).post('/login').send({ email: 'studentz@example.test', password: 'pass123' }).expect(200);
    studentToken = ls.body.token;

    // create phase and grade and subject assigned to tutor
    const ph = await Phase.create({ name: 'Test Phase' });
    phaseId = ph.id;
    const gr = await Grade.create({ name: 'Test Grade', phase_id: ph.id });
    gradeId = gr.id;
    const subj = await request(app).post('/subjects').send({ name: 'Test Subject', tutor_id: tutorId }).expect(201);

    // upload a paid resource assigned to grade
    const resUpload = await request(app).post('/resources/upload').set('Authorization', `Bearer ${tutorToken}`).field('subject_id', subj.body.id).field('title','Rpt').field('description','desc').field('price','50.00').field('grade_id', gradeId).attach('file', Buffer.from('data'), 'rpt.pdf');
    expect(resUpload.status).toBe(201);
    resourceId = resUpload.body.id;
  });

  test('student purchases resource and webhook finalizes payment', async () => {
    // create pending payment via purchase endpoint
    const purchase = await request(app).post(`/resources/${resourceId}/purchase`).set('Authorization', `Bearer ${studentToken}`).expect(201);
    expect(purchase.body).toHaveProperty('payment_id');
    paymentId = purchase.body.payment_id;
    // mock PayFast verify
    axios.post = jest.fn().mockResolvedValue({ data: 'VALID' });
    const ipn = await request(app).post('/payfast/webhook').type('form').send({ m_payment_id: paymentId, amount_gross: '50.00' });
    expect(ipn.status).toBe(200);
  });

  test('GET /admin/payments filtered by grade returns the resource payment', async () => {
    const res = await request(app).get(`/admin/payments?grade_id=${gradeId}`).set('Authorization', `Bearer ${adminToken}`).expect(200);
    expect(res.body).toHaveProperty('count');
    expect(res.body.count).toBeGreaterThanOrEqual(1);
    const payments = res.body.payments || [];
    expect(Array.isArray(payments)).toBe(true);
    const found = payments.find(p => String(p.id) === String(paymentId));
    expect(found).toBeDefined();
  });

  test('pagination works: limit and offset', async () => {
    // create additional purchases to ensure multiple rows
    for (let i=0;i<3;i++){
      const p = await request(app).post(`/resources/${resourceId}/purchase`).set('Authorization', `Bearer ${studentToken}`).expect(201);
      const pid = p.body.payment_id;
      // finalize
      axios.post = jest.fn().mockResolvedValue({ data: 'VALID' });
      await request(app).post('/payfast/webhook').type('form').send({ m_payment_id: pid, amount_gross: '50.00' });
    }
    const all = await request(app).get('/admin/payments').set('Authorization', `Bearer ${adminToken}`).expect(200);
    const total = all.body.count;
    const page = await request(app).get('/admin/payments?limit=1&offset=1').set('Authorization', `Bearer ${adminToken}`).expect(200);
    expect(page.body.payments.length).toBeLessThanOrEqual(1);
    expect(page.body.count).toBe(total);
  });

  test('CSV export returns CSV with expected headers and rows', async () => {
    const csv = await request(app).get(`/admin/payments/export?grade_id=${gradeId}&type=resource`).set('Authorization', `Bearer ${adminToken}`).expect(200);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    const text = csv.text;
    expect(text).toContain('id,type,status,total_amount');
    expect(text).toContain(String(paymentId));
  });

});

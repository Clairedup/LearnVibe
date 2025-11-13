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

describe('Booking and payment flow', () => {
  let tutorToken, studentToken, tutorId, studentId, availabilityId;

  test('signup tutor and student', async () => {
    const t = await request(app).post('/signup').send({ name: 'Tutor A', email: 'tutor@example.com', password: 'pass123', role: 'tutor' });
    expect(t.status).toBe(201);
    tutorId = t.body.id;
    const s = await request(app).post('/signup').send({ name: 'Student A', email: 'student@example.com', password: 'pass123', role: 'student' });
    expect(s.status).toBe(201);
    studentId = s.body.id;
  });

  test('login both', async () => {
    const lt = await request(app).post('/login').send({ email: 'tutor@example.com', password: 'pass123' });
    expect(lt.status).toBe(200);
    tutorToken = lt.body.token;
    const ls = await request(app).post('/login').send({ email: 'student@example.com', password: 'pass123' });
    expect(ls.status).toBe(200);
    studentToken = ls.body.token;
  });

  test('tutor adds availability', async () => {
    const res = await request(app).post('/availability').set('Authorization', `Bearer ${tutorToken}`).send({ date: '2025-12-01', start_time: '10:00', end_time: '11:00' });
    expect(res.status).toBe(201);
    expect(res.body.tutor_id).toBeDefined();
    availabilityId = res.body.id;
  });

  test('student views tutor availability and books (pending payment)', async () => {
    const list = await request(app).get(`/tutors/${tutorId}/availability`);
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body)).toBe(true);
    expect(list.body.find(s => s.id === availabilityId)).toBeTruthy();
    const book = await request(app).post('/book').set('Authorization', `Bearer ${studentToken}`).send({ availability_id: availabilityId });
    expect(book.status).toBe(201);
    // booking returned and payment pending
    expect(book.body.booking).toBeDefined();
    const createdBooking = book.body.booking;
    expect(createdBooking.payment_status).toBe('pending');
    // payment placeholder present
    expect(book.body.payfast).toBeDefined();
    expect(book.body.payfast.merchant_reference).toBeDefined();
    // store payment id for webhook simulation
    paymentId = book.body.payfast.merchant_reference;
  });

  test('double booking prevented', async () => {
    const book2 = await request(app).post('/book').set('Authorization', `Bearer ${studentToken}`).send({ availability_id: availabilityId });
    expect(book2.status).toBe(400);
    expect(book2.body.error).toBe('already_booked');
  });

  test('bookings appear for student and tutor', async () => {
    const sList = await request(app).get('/bookings').set('Authorization', `Bearer ${studentToken}`);
    expect(sList.status).toBe(200);
    expect(sList.body.length).toBeGreaterThanOrEqual(1);
    const tList = await request(app).get('/bookings').set('Authorization', `Bearer ${tutorToken}`);
    expect(tList.status).toBe(200);
    expect(tList.body.length).toBeGreaterThanOrEqual(1);
  });

  test('admin payments summary and split amounts', async () => {
  // simulate PayFast IPN: mock PayFast verification response and post IPN
  axios.post = jest.fn().mockResolvedValue({ data: 'VALID' });
  const ipn = await request(app).post('/payfast/webhook').type('form').send({ m_payment_id: paymentId, payment_status: 'COMPLETE', amount_gross: '300.00' });
    expect(ipn.status).toBe(200);

    // now booking should be marked paid and payment completed
    const sList = await request(app).get('/bookings').set('Authorization', `Bearer ${studentToken}`);
    const booking = sList.body[0];
    const { Booking: BookingModel, Payment: PaymentModel } = sequelize.models;
    const freshBooking = await BookingModel.findByPk(booking.id, { include: [PaymentModel] });
    expect(freshBooking).toBeTruthy();
    const p = freshBooking.Payment || (freshBooking.Payments && freshBooking.Payments[0]);
    expect(p).toBeTruthy();
    expect(parseFloat(p.total_amount)).toBeCloseTo(300.00);
    expect(parseFloat(p.tutor_amount)).toBeCloseTo(250.00);
    expect(parseFloat(p.platform_amount)).toBeCloseTo(50.00);
    expect(p.status).toBe('completed');
  });

});

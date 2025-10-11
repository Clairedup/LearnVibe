'use strict';

const request = require('supertest');
const app = require('../app');
const { sequelize, User } = require('../models');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Schools', () => {
  test('admin can create and list schools', async () => {
    const admin = await User.create({ name: 'Admin', email: 'a@x.com', password: 'pw', role: 'admin', verified: true });
    const token = jwt.sign({ id: admin.id, role: admin.role }, JWT_SECRET, { expiresIn: '1h' });

    const createRes = await request(app).post('/schools').set('Authorization', `Bearer ${token}`).send({ name: 'Test School' });
    expect(createRes.statusCode).toBe(201);

    const listRes = await request(app).get('/schools').set('Authorization', `Bearer ${token}`);
    expect(listRes.statusCode).toBe(200);
    expect(Array.isArray(listRes.body)).toBe(true);
  });
});

'use strict';

const request = require('supertest');
const app = require('../app');
const { sequelize, User } = require('../models');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Auth', () => {
  test('signup and login flow', async () => {
    const signupRes = await request(app).post('/auth/signup').send({ name: 'Test', email: 't@example.com', password: 'secret' });
    expect(signupRes.statusCode).toBe(201);

    // mark user as verified to allow login
    const user = await User.findOne({ where: { email: 't@example.com' } });
    user.verified = true;
    await user.save();

    const loginRes = await request(app).post('/auth/login').send({ email: 't@example.com', password: 'secret' });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.token).toBeDefined();
  });
});

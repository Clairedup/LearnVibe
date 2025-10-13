const request = require('supertest');
const app = require('../../app');
const { sequelize, User } = require('../../models');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.TEST_JWT_SECRET || process.env.JWT_SECRET || 'test-secret';

describe('Auth endpoints (basic)', ()=>{
  beforeAll(async ()=>{ await sequelize.sync({ force: true }); });
  test('register -> login -> me', async ()=>{
    const email = 'testuser@example.com';
    const password = 'pw12345';
    const r = await request(app).post('/api/v1/auth/register').send({ name: 'Test', email, password });
    expect(r.statusCode).toBe(201);
    const login = await request(app).post('/api/v1/auth/login').send({ email, password });
    expect(login.statusCode).toBe(200);
    const token = login.body.token;
    const me = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.statusCode).toBe(200);
    expect(me.body).toHaveProperty('email');
  });
});

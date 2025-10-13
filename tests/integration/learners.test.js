const request = require('supertest');
const app = require('../../app');
const { sequelize, User } = require('../../models');

describe('Learners endpoints', ()=>{
  let adminToken;
  beforeAll(async ()=>{
    await sequelize.sync({ force: true });
    const admin = await User.create({ name: 'Admin', email: 'admin-l@t.com', password: 'pw', role: 'admin', verified: true });
    const jwt = require('jsonwebtoken');
    adminToken = jwt.sign({ id: admin.id, role: admin.role }, process.env.TEST_JWT_SECRET || process.env.JWT_SECRET || 'test-secret');
  });

  test('create, list, show, update, delete learner', async ()=>{
    const agent = request(app);
    const create = await agent.post('/api/v1/learners').set('Authorization', `Bearer ${adminToken}`).send({ name: 'L1', email: 'l1@example.com', password:'pw12345' });
    expect(create.statusCode).toBe(201);
    const list = await agent.get('/api/v1/learners').set('Authorization', `Bearer ${adminToken}`);
    expect(list.statusCode).toBe(200);
    expect(Array.isArray(list.body)).toBe(true);
    const id = create.body.id;
    const show = await agent.get(`/api/v1/learners/${id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(show.statusCode).toBe(200);
    const upd = await agent.put(`/api/v1/learners/${id}`).set('Authorization', `Bearer ${adminToken}`).send({ name: 'L1b' });
    expect(upd.statusCode).toBe(200);
    const del = await agent.delete(`/api/v1/learners/${id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(del.statusCode).toBe(200);
  });
});

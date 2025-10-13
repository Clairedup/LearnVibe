const request = require('supertest');
const app = require('../../app');
const { sequelize, User } = require('../../models');
const jwt = require('jsonwebtoken');
const path = require('path');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';

describe('Terms of Service enforcement', () => {
  beforeAll(async () => { await sequelize.sync({ force: true }); });
  afterAll(async () => { await sequelize.close(); });

  test('user without tosAcceptedAt is blocked, after accepting can upload', async () => {
    const user = await User.create({ name: 'TOSUser', email: 'tos@example.com', password: 'pw', role: 'admin', verified: true });
    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '1h' });

    // attempt to upload (should be blocked)
    const res1 = await request(app).post('/content/upload').set('Authorization', `Bearer ${token}`).attach('file', Buffer.from('hello'), 'test.txt');
    expect(res1.status).toBe(403);
    expect(res1.body && (res1.body.error === 'Please accept the Terms of Service before uploading.' || typeof res1.body.error === 'string')).toBe(true);

    // accept TOS
    const res2 = await request(app).post('/users/accept-tos').set('Authorization', `Bearer ${token}`).send();
    expect(res2.status).toBe(200);
    expect(res2.body.ok).toBe(true);

    // retry upload - should succeed
    const res3 = await request(app).post('/content/upload').set('Authorization', `Bearer ${token}`).attach('file', Buffer.from('hello'), 'test.txt');
    expect([200,201]).toContain(res3.status);
  });
});

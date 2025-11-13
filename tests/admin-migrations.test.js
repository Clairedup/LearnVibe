const request = require('supertest');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-123';
process.env.NODE_ENV = 'test';

const app = require('../learnvibe-minimal/backend/app');
const sequelize = require('../learnvibe-minimal/backend/db');

describe('Admin migrations endpoint', () => {
  let User;

  beforeAll(async () => {
    User = sequelize.models.User;
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    try{ await sequelize.close(); }catch(e){}
  });

  beforeEach(async () => {
    // clear data
    const tables = Object.keys(sequelize.models);
    for (const t of tables) await sequelize.models[t].destroy({ where: {}, force: true });
  });

  test('admin can query migrations and receives migrated users', async () => {
    // create a legacy user and trigger migration via login
    const legacyPassword = 'legacy123';
    const sha = crypto.createHash('sha256').update(legacyPassword).digest('hex');
    const legacy = await User.create({ name: 'Legacy', email: 'legacy.admintest@example.test', password_hash: sha, role: 'tutor' });

    // login to trigger migration
    await request(app).post('/login').send({ email: legacy.email, password: legacyPassword }).expect(200);

    // create admin user directly in DB (signup doesn't allow admin role)
    const admin = await User.create({ name: 'Admin', email: 'admin@example.test', password_hash: bcrypt.hashSync('adminpass', 10), role: 'admin' });
    const adminToken = jwt.sign({ sub: admin.id, role: admin.role, email: admin.email }, process.env.JWT_SECRET, { expiresIn: '1h' });

    const res = await request(app).get('/admin/migrations?days=7').set('Authorization', `Bearer ${adminToken}`).expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    // should include the migrated legacy user's email
    const emails = res.body.map(u => u.email);
    expect(emails).toContain(legacy.email);
  });

  test('non-admin receives 403', async () => {
    // create a normal tutor via signup and login to get token
    await request(app).post('/signup').send({ name: 'Tutor', email: 'tutor.nonadmin@example.test', password: 'tpwd', role: 'tutor' }).expect(201);
    const login = await request(app).post('/login').send({ email: 'tutor.nonadmin@example.test', password: 'tpwd' }).expect(200);
    const token = login.body.token;

    await request(app).get('/admin/migrations').set('Authorization', `Bearer ${token}`).expect(403);
  });
});

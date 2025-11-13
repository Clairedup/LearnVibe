const request = require('supertest');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

// Ensure predictable secret for tests
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-123';
process.env.NODE_ENV = 'test';

const app = require('../learnvibe-minimal/backend/app');
const sequelize = require('../learnvibe-minimal/backend/db');

describe('Login migration (legacy SHA256 -> bcrypt)', () => {
  let User;

  beforeAll(async () => {
    // Ensure models are registered by requiring the app above.
    // Sequelize models are available on sequelize.models
    User = sequelize.models.User;
    // Force sync a fresh DB for tests
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    try{ await sequelize.close(); }catch(e){}
  });

  beforeEach(async () => {
    // clean tables between tests
    const tables = Object.keys(sequelize.models);
    for (const t of tables) await sequelize.models[t].destroy({ where: {}, force: true });
  });

  test('bcrypt-success login for new user returns JWT', async () => {
    const signupRes = await request(app)
      .post('/signup')
      .send({ name: 'New Tutor', email: 'new.tutor@example.test', password: 'strongpass', role: 'tutor' })
      .expect(201);

    expect(signupRes.body).toHaveProperty('id');

    const loginRes = await request(app)
      .post('/login')
      .send({ email: 'new.tutor@example.test', password: 'strongpass' })
      .expect(200);

    expect(loginRes.body).toHaveProperty('token');
    const decoded = jwt.verify(loginRes.body.token, process.env.JWT_SECRET);
    expect(decoded).toHaveProperty('sub');
    expect(decoded).toHaveProperty('email', 'new.tutor@example.test');
  });

  test('legacy SHA256 login migrates to bcrypt and allows subsequent login', async () => {
    // Create legacy user with SHA256(password) hex
    const password = 'oldsecret';
    const sha = crypto.createHash('sha256').update(password).digest('hex');
    const legacy = await User.create({ name: 'Legacy Tutor', email: 'legacy.tutor@example.test', password_hash: sha, role: 'tutor' });

    // Login should succeed and trigger migration
    const loginRes = await request(app)
      .post('/login')
      .send({ email: 'legacy.tutor@example.test', password })
      .expect(200);

    expect(loginRes.body).toHaveProperty('token');
    // After login, fetch user and assert password_hash no longer looks like legacy SHA
    const refreshed = await User.findByPk(legacy.id, { raw: true });
    expect(refreshed).toHaveProperty('password_hash');
    expect(/^[a-f0-9]{64}$/i.test(refreshed.password_hash)).toBe(false);
    // bcrypt hashes start with $2
    expect(refreshed.password_hash.startsWith('$2')).toBe(true);

    // Ensure user can login again with same password
    const loginAgain = await request(app)
      .post('/login')
      .send({ email: 'legacy.tutor@example.test', password })
      .expect(200);
    expect(loginAgain.body).toHaveProperty('token');
  });

  test('failed login with wrong password returns 401 and no token', async () => {
    // Create a regular user
    await request(app)
      .post('/signup')
      .send({ name: 'Student', email: 'student@example.test', password: 'studentpass', role: 'student' })
      .expect(201);

    const badLogin = await request(app)
      .post('/login')
      .send({ email: 'student@example.test', password: 'wrongpass' })
      .expect(401);

    expect(badLogin.body).not.toHaveProperty('token');
  });
});

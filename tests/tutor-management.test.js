const request = require('supertest');
const fs = require('fs');
const path = require('path');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-123';
jest.setTimeout(60000);

const app = require('../learnvibe-minimal/backend/app');
const sequelize = require('../learnvibe-minimal/backend/db');

describe('Tutor dashboard and resource management', () => {
  let User, Subject, Resource;

  beforeAll(async () => {
    User = sequelize.models.User;
    Subject = sequelize.models.Subject;
    Resource = sequelize.models.Resource;
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    try{ await sequelize.close(); }catch(e){}
  });

  beforeEach(async () => {
    const tables = Object.keys(sequelize.models);
    for (const t of tables) await sequelize.models[t].destroy({ where: {}, force: true });
  });

  test('tutor can view dashboard, upload, update, and delete resources; others forbidden', async () => {
    // create users
    await request(app).post('/signup').send({ name: 'Tutor A', email: 'tutor.a@example.test', password: 'tapwd', role: 'tutor' }).expect(201);
    await request(app).post('/signup').send({ name: 'Tutor B', email: 'tutor.b@example.test', password: 'tbpwd', role: 'tutor' }).expect(201);
    await request(app).post('/signup').send({ name: 'Student', email: 'student.x@example.test', password: 'spwd', role: 'student' }).expect(201);

    const users = await request(app).get('/users').expect(200);
    const tutorA = users.body.find(u => u.email === 'tutor.a@example.test');
    const tutorB = users.body.find(u => u.email === 'tutor.b@example.test');

    // create subject assigned to tutorA
    const createSub = await request(app).post('/subjects').send({ name: 'Chemistry', tutor_id: tutorA.id }).expect(201);
    const subject = createSub.body;

    // login tutorA
    const loginA = await request(app).post('/login').send({ email: 'tutor.a@example.test', password: 'tapwd' }).expect(200);
    const tokenA = loginA.body.token;

    // upload file with metadata
    const tmpDir = path.join(__dirname, '..', 'learnvibe-minimal', 'data', 'resources');
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
    const tmpFile = path.join(tmpDir, `tst-${Date.now()}.txt`);
    fs.writeFileSync(tmpFile, 'tutor resource');

    const uploadRes = await request(app).post('/resources/upload').set('Authorization', `Bearer ${tokenA}`).field('subject_id', subject.id).field('title', 'Intro').field('description', 'Lesson 1').attach('file', tmpFile).expect(201);
    expect(uploadRes.body).toHaveProperty('id');
    const resourceId = uploadRes.body.id;

    // dashboard should show subject and resource
    const dash = await request(app).get('/tutor/dashboard').set('Authorization', `Bearer ${tokenA}`).expect(200);
    expect(dash.body).toHaveProperty('subject');
    expect(dash.body.subject.id).toBe(subject.id);
    expect(Array.isArray(dash.body.resources)).toBe(true);

    // update metadata
    const update = await request(app).put(`/resources/${resourceId}`).set('Authorization', `Bearer ${tokenA}`).send({ title: 'Intro Updated', description: 'Updated' }).expect(200);
    expect(update.body).toHaveProperty('title', 'Intro Updated');

    // another tutor cannot update
    const loginB = await request(app).post('/login').send({ email: 'tutor.b@example.test', password: 'tbpwd' }).expect(200);
    const tokenB = loginB.body.token;
    await request(app).put(`/resources/${resourceId}`).set('Authorization', `Bearer ${tokenB}`).send({ title: 'x' }).expect(403);

    // student cannot delete
    const loginS = await request(app).post('/login').send({ email: 'student.x@example.test', password: 'spwd' }).expect(200);
    const tokenS = loginS.body.token;
    await request(app).delete(`/resources/${resourceId}`).set('Authorization', `Bearer ${tokenS}`).expect(403);

    // owner tutor deletes
    await request(app).delete(`/resources/${resourceId}`).set('Authorization', `Bearer ${tokenA}`).expect(200);

    // cleanup
    try{ fs.unlinkSync(tmpFile); }catch(e){}
  });
});

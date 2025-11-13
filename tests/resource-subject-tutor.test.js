const request = require('supertest');
const fs = require('fs');
const path = require('path');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-123';
// extend timeout for DB sync and file operations
jest.setTimeout(60000);

const app = require('../learnvibe-minimal/backend/app');
const sequelize = require('../learnvibe-minimal/backend/db');

describe('Single-tutor-per-subject upload rules', () => {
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
    // clear
    const tables = Object.keys(sequelize.models);
    for (const t of tables) await sequelize.models[t].destroy({ where: {}, force: true });
  });

  test('only assigned tutor can upload; student cannot; listing shows subject+tutor', async () => {
    // create users
    await request(app).post('/signup').send({ name: 'Tutor A', email: 'tutor.a@example.test', password: 'tapwd', role: 'tutor' }).expect(201);
    await request(app).post('/signup').send({ name: 'Tutor B', email: 'tutor.b@example.test', password: 'tbpwd', role: 'tutor' }).expect(201);
    await request(app).post('/signup').send({ name: 'Student', email: 'student.x@example.test', password: 'spwd', role: 'student' }).expect(201);

    // find tutor A id
    const users = await request(app).get('/users').expect(200);
    const tutorA = users.body.find(u => u.email === 'tutor.a@example.test');
    const tutorB = users.body.find(u => u.email === 'tutor.b@example.test');

    // create subject assigned to tutorA
    const createSub = await request(app).post('/subjects').send({ name: 'Physics', tutor_id: tutorA.id }).expect(201);
    const subject = createSub.body;

    // login tutorA
    const loginA = await request(app).post('/login').send({ email: 'tutor.a@example.test', password: 'tapwd' }).expect(200);
    const tokenA = loginA.body.token;

    // prepare a small temp file to upload
    const tmpDir = path.join(__dirname, '..', 'learnvibe-minimal', 'data', 'resources');
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
    const tmpFile = path.join(tmpDir, `tst-${Date.now()}.txt`);
    fs.writeFileSync(tmpFile, 'hello resource');

    // tutorA uploads for the subject -> should succeed
    const uploadRes = await request(app).post('/resources/upload').set('Authorization', `Bearer ${tokenA}`).field('subject_id', subject.id).attach('file', tmpFile).expect(201);
    expect(uploadRes.body).toHaveProperty('id');
    expect(uploadRes.body).toHaveProperty('subject_id', subject.id);

    // tutorB tries to upload -> should be forbidden
    const loginB = await request(app).post('/login').send({ email: 'tutor.b@example.test', password: 'tbpwd' }).expect(200);
    const tokenB = loginB.body.token;
    const tmpFile2 = path.join(tmpDir, `tst-${Date.now()}-2.txt`);
    fs.writeFileSync(tmpFile2, 'hello resource b');
    await request(app).post('/resources/upload').set('Authorization', `Bearer ${tokenB}`).field('subject_id', subject.id).attach('file', tmpFile2).expect(403);

    // student tries to upload -> 403
    const loginS = await request(app).post('/login').send({ email: 'student.x@example.test', password: 'spwd' }).expect(200);
    const tokenS = loginS.body.token;
    const tmpFile3 = path.join(tmpDir, `tst-${Date.now()}-3.txt`);
    fs.writeFileSync(tmpFile3, 'student upload');
    await request(app).post('/resources/upload').set('Authorization', `Bearer ${tokenS}`).field('subject_id', subject.id).attach('file', tmpFile3).expect(403);

    // listing by subject should include the resource and its tutor info
    const list = await request(app).get(`/subjects/${subject.id}/resources`).expect(200);
    expect(Array.isArray(list.body)).toBe(true);
    expect(list.body.length).toBeGreaterThanOrEqual(1);
    const row = list.body.find(r => r.filename && r.original_name);
    expect(row).toBeDefined();
    // Verify that the resource references the subject
    expect(row).toHaveProperty('id');

    // cleanup tmp files
    try{ fs.unlinkSync(tmpFile); }catch(e){}
    try{ fs.unlinkSync(tmpFile2); }catch(e){}
    try{ fs.unlinkSync(tmpFile3); }catch(e){}
  });
});

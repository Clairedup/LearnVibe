const request = require('supertest');
const app = require('../../app');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const { sequelize, Content, User, DownloadLink } = require('../../models');

const JWT_SECRET = process.env.TEST_JWT_SECRET || process.env.JWT_SECRET || 'test-secret';
process.env.SKIP_FFMPEG = '1';

describe('Admin content-search and worker', ()=>{
  let adminToken;
  beforeAll(async ()=>{
    await sequelize.sync({ force: true });
    // create sample contents
    await Content.create({ title: 'Introduction to Algebra', userId: 1, status: 'approved' });
    await Content.create({ title: 'Algebra: Advanced', userId: 1, status: 'approved' });
    await Content.create({ title: 'Biology Basics', userId: 1, status: 'approved' });
    // create admin user
    const admin = await User.create({ email: 'admin@local', role: 'admin', password: 'x' });
    adminToken = jwt.sign({ id: admin.id, role: admin.role }, JWT_SECRET, { expiresIn: '1h' });
  });

  test('returns matches for query (JWT auth)', async ()=>{
    const res = await request(app).get('/api/v1/admin/content-search?q=Algebra').set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
    expect(res.body[0]).toHaveProperty('id');
    expect(res.body[0]).toHaveProperty('title');
  });

  test('empty query returns empty array (JWT auth)', async ()=>{
    const res = await request(app).get('/api/v1/admin/content-search?q=').set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(0);
  });

  test('POST /admin/run-video-worker updates downloadlink and appends log', async ()=>{
    // create a content + downloadlink for worker to process
    const content = await Content.create({ title: 'Worker Video', link: '/uploads/dummy.mp4' });
    const dl = await DownloadLink.create({ token: require('crypto').randomBytes(8).toString('hex'), contentId: content.id, watermarkText: 'wm', createdBy: 1, expiresAt: new Date(Date.now()+3600*1000) });

    const res = await request(app).post('/api/v1/admin/run-video-worker').set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('processed');
    const processed = res.body.processed || [];
    expect(processed.length).toBeGreaterThanOrEqual(1);

    // verify that the specific downloadlink id was included in processed
    const ids = processed.map(p=>p.id);
    expect(ids).toContain(dl.id);

  // verify processed items include generatedPath and preGenerated (dry-run will set generatedPath)
  const item = processed.find(p=>p.id === dl.id) || processed[0];
  expect(item).toBeDefined();
  expect(item).toHaveProperty('generatedPath');
  expect(item).toHaveProperty('preGenerated');

    // optional: verify the generatedPath points to an existing file (dry-run should create a simulated file)
    if (item.generatedPath){
      // normalize like run-video-worker.test.js: resolve relative '/storage/..' to repo root
      const repoRoot = path.join(__dirname, '..', '..');
      const wmPath = path.join(repoRoot, item.generatedPath.replace(/^[\/]/, ''));
      expect(fs.existsSync(wmPath)).toBe(true);
    }

  // verify logs contain PREGENERATED VIDEO entry
    const logsPath = path.join(process.cwd(), 'logs', 'actions.log');
    const logs = fs.existsSync(logsPath) ? fs.readFileSync(logsPath, 'utf8') : '';
    const found = logs.includes(`PREGENERATED VIDEO ${dl.id}`) || logs.includes(`PREGENERATED VIDEO ${processed[0] && processed[0].id}`);
    expect(found).toBe(true);
  });
});

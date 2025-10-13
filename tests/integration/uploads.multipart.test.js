const request = require('supertest');
const express = require('express');
const fs = require('fs');
const path = require('path');

const uploadsRoute = require('../../routes/uploads');

describe('uploads multipart local fallback', () => {
  let app;
  beforeAll(()=>{
    app = express();
    app.use(express.json());
    // simple auth stub: attach user
      app.use((req,res,next)=>{ req.user = { id: 'testuser', role: 'tutor' }; next(); });
    app.use('/uploads', uploadsRoute);
  });

  test('presign endpoint requires filename', async ()=>{
    const res = await request(app).post('/uploads/presign').send({});
    expect(res.status).toBe(400);
  });

  test('multipart init -> create part files -> complete assembles file', async ()=>{
    const filename = 'bigfile.bin';
    // init
    const initRes = await request(app).post('/uploads/multipart/init').send({ filename });
    expect(initRes.status).toBe(200);
    const { uploadId, key } = initRes.body;
    expect(uploadId).toBeDefined();
    expect(key).toBeDefined();

    // presign for part 1 (should return a local path URL)
    const partRes = await request(app).post(`/uploads/multipart/${uploadId}/part`).send({ key, partNumber: 1 });
    expect(partRes.status).toBe(200);
    const { url } = partRes.body;
    expect(url).toBeDefined();

    // simulate client uploading part by writing file to uploads/multipart/<uploadId>/1
    const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
    const partDir = path.join(uploadsDir, 'multipart', uploadId);
    fs.mkdirSync(partDir, { recursive: true });
    const partPath = path.join(partDir, '1');
    fs.writeFileSync(partPath, 'part-1-data');

    // complete
    const completeRes = await request(app).post(`/uploads/multipart/${uploadId}/complete`).send({ key, parts: [{ partNumber: 1 }] });
    expect(completeRes.status).toBe(200);
    const assembledUrl = completeRes.body.url;
    expect(assembledUrl).toBeDefined();

    // assembled file should exist under uploads/<key>
    const assembledPath = path.join(__dirname, '..', '..', assembledUrl.replace(/^\//,''));
    expect(fs.existsSync(assembledPath)).toBe(true);
    const data = fs.readFileSync(assembledPath, 'utf8');
    expect(data).toContain('part-1-data');
  });
});

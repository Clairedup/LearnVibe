const request = require('supertest');
const express = require('express');
const fs = require('fs');
const path = require('path');
const uploadsRoute = require('../../routes/uploads');

describe('uploads presign -> PUT -> complete flow (local fallback)', ()=>{
  let app;
  beforeAll(()=>{
    app = express();
    app.use(express.json());
    app.use((req,res,next)=>{ req.user = { id: 'testuser', role: 'tutor' }; next(); });
    app.use('/uploads', uploadsRoute);
  });

  test('single file presign and PUT', async ()=>{
    const presign = await request(app).post('/uploads/presign').send({ filename: 'single.txt', contentType: 'text/plain', size: 20 });
    expect(presign.status).toBe(200);
    const { url, key } = presign.body;
    // perform PUT to local path
    const putRes = await request(app).put(url).send('hello world');
    expect(putRes.status).toBe(200);
    // check file exists
    const p = path.join(__dirname, '..', '..', url.replace(/^\//,''));
    expect(fs.existsSync(p)).toBe(true);
  });

  test('multipart full flow', async ()=>{
    const init = await request(app).post('/uploads/multipart/init').send({ filename: 'multi.bin', contentType: 'application/octet-stream', totalSize: 12 });
    expect(init.status).toBe(200);
    const { uploadId, key } = init.body;
    // part 1
    const p1 = await request(app).post(`/uploads/multipart/${uploadId}/part`).send({ key, partNumber: 1, partSize: 6 });
    expect(p1.status).toBe(200);
    const url1 = p1.body.url;
    const put1 = await request(app).put(url1).send('partone');
    expect(put1.status).toBe(200);
    // part 2
    const p2 = await request(app).post(`/uploads/multipart/${uploadId}/part`).send({ key, partNumber: 2, partSize: 6 });
    expect(p2.status).toBe(200);
    const url2 = p2.body.url;
    const put2 = await request(app).put(url2).send('parttwo');
    expect(put2.status).toBe(200);
    // complete
    const complete = await request(app).post(`/uploads/multipart/${uploadId}/complete`).send({ key, parts: [{ partNumber: 1 }, { partNumber: 2 }] });
    expect(complete.status).toBe(200);
    const assembled = complete.body.url;
    const assembledPath = path.join(__dirname, '..', '..', assembled.replace(/^\//,''));
    expect(fs.existsSync(assembledPath)).toBe(true);
    const data = fs.readFileSync(assembledPath, 'utf8');
    expect(data).toContain('partone');
    expect(data).toContain('parttwo');
  });
});

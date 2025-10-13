const request = require('supertest');
const express = require('express');
const uploadsRoute = require('../../routes/uploads');

describe('uploads validation', ()=>{
  let app;
  beforeAll(()=>{
    app = express();
    app.use(express.json());
    app.use((req,res,next)=>{ req.user = { id: 'testuser', role: 'tutor' }; next(); });
    app.use('/uploads', uploadsRoute);
  });

  test('presign rejects invalid contentType', async ()=>{
    const res = await request(app).post('/uploads/presign').send({ filename: 'x.exe', contentType: 'application/x-msdownload' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('invalid_content_type');
  });

  test('multipart part presign rejects too large partSize', async ()=>{
    // init
    const init = await request(app).post('/uploads/multipart/init').send({ filename: 'big.bin' });
    expect(init.status).toBe(200);
    const { uploadId, key } = init.body;
    // request part presign with very large size
    const part = await request(app).post(`/uploads/multipart/${uploadId}/part`).send({ key, partNumber: 1, partSize: 999999999 });
    expect(part.status).toBe(400);
    expect(part.body.error).toBe('part_too_large');
  });
});

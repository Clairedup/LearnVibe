const request = require('supertest');
const express = require('express');

const uploadsRoute = require('../../routes/uploads');

describe('uploads route', ()=>{
  let app;
  beforeAll(()=>{
    app = express();
    app.use(express.json());
    // mock auth middleware
    app.use((req,res,next)=>{ req.user = { id: 'test-user' }; next(); });
    app.use('/uploads', uploadsRoute);
  });

  test('presign returns url and key', async ()=>{
    const res = await request(app).post('/uploads/presign').send({ filename: 'a.pdf' });
    expect(res.status).toBe(200);
    expect(res.body.url).toBeDefined();
    expect(res.body.key).toBeDefined();
  });
});

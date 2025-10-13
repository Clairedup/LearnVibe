const request = require('supertest');
const express = require('express');
const { Upload } = require('../../models');
const uploadsRoute = require('../../routes/uploads');

describe('uploads status and parts endpoints', ()=>{
  let app;
  beforeAll(async ()=>{
    app = express();
    app.use(express.json());
    app.use('/uploads', uploadsRoute);
    // create upload record owned by user 'owner'
    await Upload.sync();
    await Upload.create({ uploadId: 'u-1', key: 'u-1-key', userId: 'owner', filename: 'a.bin', status: 'initiated', parts: [{ partNumber: 1 }] });
  });

  test('owner can fetch status', async ()=>{
    app.use((req,res,next)=>{ req.user = { id: 'owner', role: 'tutor' }; next(); });
    const res = await request(app).get('/uploads/u-1/status');
    expect(res.status).toBe(200);
    expect(res.body.upload).toBeDefined();
  });

  test('non-owner cannot fetch status', async ()=>{
    // mount a fresh app without owner middleware
    const app2 = express(); app2.use(express.json()); app2.use((req,res,next)=>{ req.user = { id: 'someone', role: 'tutor' }; next(); }); app2.use('/uploads', uploadsRoute);
    const res = await request(app2).get('/uploads/u-1/status');
    expect(res.status).toBe(403);
  });

  test('admin can fetch parts', async ()=>{
    const app3 = express(); app3.use(express.json()); app3.use((req,res,next)=>{ req.user = { id: 'x', role: 'admin' }; next(); }); app3.use('/uploads', uploadsRoute);
    const res = await request(app3).get('/uploads/u-1/parts');
    expect(res.status).toBe(200);
    expect(res.body.parts).toBeDefined();
  });
});

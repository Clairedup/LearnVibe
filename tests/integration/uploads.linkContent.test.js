const request = require('supertest');
const express = require('express');
const path = require('path');
const fs = require('fs');
const { Upload, Content } = require('../../models');
const uploadsRoute = require('../../routes/uploads');

describe('uploads -> content linking', ()=>{
  let app;
  beforeAll(async ()=>{
    app = express(); app.use(express.json());
    app.use((req,res,next)=>{ req.user = { id: 'uploader', role: 'tutor' }; next(); });
    app.use('/uploads', uploadsRoute);
    // ensure Upload table exists
    await Upload.sync();
  });

  test('single-file PUT creates content and links upload', async ()=>{
    const presign = await request(app).post('/uploads/presign').send({ filename: 'single2.txt', contentType: 'text/plain', size: 10 });
    expect(presign.status).toBe(200);
    const { url, key } = presign.body;
    // perform PUT
    const putRes = await request(app).put(url).send('hello');
    expect(putRes.status).toBe(200);
    // find upload record
    const up = await Upload.findOne({ where: { key } });
    expect(up).toBeTruthy();
    expect(up.contentId).toBeTruthy();
    const content = await Content.findByPk(up.contentId);
    expect(content).toBeTruthy();
    expect(content.link).toBeDefined();
  });

  test('multipart complete creates content and links upload', async ()=>{
    const init = await request(app).post('/uploads/multipart/init').send({ filename: 'multi2.bin', contentType: 'application/octet-stream', totalSize: 12 });
    expect(init.status).toBe(200);
    const { uploadId, key } = init.body;
    // write parts via PUT
    const part1 = await request(app).post(`/uploads/multipart/${uploadId}/part`).send({ key, partNumber: 1, partSize: 6 });
    const url1 = part1.body.url; await request(app).put(url1).send('part1');
    const part2 = await request(app).post(`/uploads/multipart/${uploadId}/part`).send({ key, partNumber: 2, partSize: 6 });
    const url2 = part2.body.url; await request(app).put(url2).send('part2');
    const complete = await request(app).post(`/uploads/multipart/${uploadId}/complete`).send({ key, parts: [{ partNumber: 1 }, { partNumber: 2 }] });
    expect(complete.status).toBe(200);
    const up = await Upload.findOne({ where: { uploadId, key } });
    expect(up.contentId).toBeTruthy();
    const content = await Content.findByPk(up.contentId);
    expect(content).toBeTruthy();
    expect(content.link).toBeDefined();
  });
});

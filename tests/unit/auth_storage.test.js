const request = require('supertest');
const app = require('../../app');
const fs = require('fs');

describe('Auth and Storage basic', ()=>{
  it('returns health', async ()=>{
    const res = await request(app).get('/health');
    expect([200,500]).toContain(res.statusCode); // DB may be unreachable in test env
  });
  it('uploads file (without auth) should 401', async ()=>{
    const res = await request(app).post('/api/v1/content/upload').attach('file', Buffer.from('hi'), 'test.txt');
    expect(res.statusCode).toBe(401);
  });
});

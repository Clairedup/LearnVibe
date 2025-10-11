"use strict";

// Simple performance test harness using autocannon
const autocannon = require('autocannon');

const url = process.argv[2] || 'http://localhost:3000';

async function run(){
  console.log('Running perf test against', url);
  const result = await autocannon({ url: url + '/content', connections: 50, duration: 20, method: 'GET' });
  console.log('Content list test done');
  console.log(result);

  const r2 = await autocannon({ url: url + '/auth/login', connections: 20, duration: 10, method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 't@example.com', password: 'pw' }) });
  console.log('Login test done');
  console.log(r2);
}

run().catch(err => { console.error(err); process.exit(1) });

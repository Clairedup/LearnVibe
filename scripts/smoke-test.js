const http = require('http');

function postJson(path, data){
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: 'localhost', port: process.env.PORT || 3000, path, method: 'POST', headers: { 'Content-Type': 'application/json' } }, res => {
      let body = '';
      res.on('data', d => body += d.toString());
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.write(JSON.stringify(data));
    req.end();
  });
}

function get(path){
  return new Promise((resolve, reject) => {
    http.get({ hostname: 'localhost', port: process.env.PORT || 3000, path }, res => {
      let body = '';
      res.on('data', d => body += d.toString());
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

(async () => {
  try{
  // Checking /health
    const h = await get('/health');
  // health status: hidden in tests
    if (h.status !== 200) throw new Error('/health failed');

  // Checking /graphql
    const g = await postJson('/graphql', { query: '{ __schema { queryType { name } } }' });
  // graphql response hidden in tests
    if (g.status !== 200) throw new Error('/graphql failed');

  // Smoke test passed (log removed)
    process.exit(0);
  }catch(e){
    console.error('Smoke test failed', e.message || e);
    process.exit(2);
  }
})();

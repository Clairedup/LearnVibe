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
    console.log('Checking /health...');
    const h = await get('/health');
    console.log('health', h.status, h.body);
    if (h.status !== 200) throw new Error('/health failed');

    console.log('Checking /graphql...');
    const g = await postJson('/graphql', { query: '{ __schema { queryType { name } } }' });
    console.log('graphql', g.status, g.body.substring(0,200));
    if (g.status !== 200) throw new Error('/graphql failed');

    console.log('Smoke test passed');
    process.exit(0);
  }catch(e){
    console.error('Smoke test failed', e.message || e);
    process.exit(2);
  }
})();

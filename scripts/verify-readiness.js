const http = require('http');

function get(path){
  return new Promise((resolve, reject) => {
    http.get({ hostname: 'localhost', port: process.env.PORT || 3000, path }, res => {
      let body = '';
      res.on('data', d => body += d.toString());
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

(async ()=>{
  try{
    console.log('Checking /health...');
    const h = await get('/health');
    console.log('health', h.status);
    if (h.status !== 200) throw new Error('/health failed');

    console.log('Checking /graphql introspection...');
    const g = await new Promise((resolve,reject)=>{
      const req = http.request({ hostname: 'localhost', port: process.env.PORT || 3000, path: '/graphql', method: 'POST', headers: { 'Content-Type': 'application/json' } }, res => {
        let body = '';
        res.on('data', d => body += d.toString());
        res.on('end', () => resolve({ status: res.statusCode, body }));
      });
      req.on('error', reject);
      req.write(JSON.stringify({ query: '{ __schema { queryType { name } } }' }));
      req.end();
    });
    console.log('graphql status', g.status);
    if (g.status !== 200) throw new Error('/graphql failed');

    console.log('Readiness checks passed');
    process.exit(0);
  }catch(e){
    console.error('Readiness failed', e.message || e);
    process.exit(2);
  }
})();

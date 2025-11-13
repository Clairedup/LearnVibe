const http = require('http');
const url = 'http://localhost:3001/health';
const maxAttempts = 10;
const delay = 500; // ms
let attempt = 0;

function check() {
  attempt++;
  const req = http.get(url, (res) => {
    let data = '';
    res.on('data', (c) => data += c);
    res.on('end', () => {
      console.log('HEALTH_STATUS', res.statusCode, data);
      process.exit(res.statusCode === 200 ? 0 : 2);
    });
  });
  req.on('error', (e) => {
    if (attempt < maxAttempts) {
      console.log(`health attempt ${attempt} failed: ${e.message}, retrying in ${delay}ms`);
      setTimeout(check, delay);
    } else {
      console.error('health check failed:', e.message);
      process.exit(2);
    }
  });
}

// small initial delay to allow server to start
setTimeout(check, 300);

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

function login(email, password){
  return new Promise((resolve, reject)=>{
    const data = JSON.stringify({ email, password });
    const req = http.request({ hostname: 'localhost', port: 3001, path: '/login', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, res=>{
      let body=''; res.on('data',c=>body+=c); res.on('end',()=>{
        try{ const j = JSON.parse(body); if (j.token) resolve(j.token); else reject(new Error('no token: '+body)); }catch(e){ reject(e); }
      });
    });
    req.on('error', reject);
    req.write(data); req.end();
  });
}

function uploadFile(token, filePath, subjectIds){
  return new Promise((resolve, reject)=>{
    const boundary = '----LearnVibeBoundary' + Date.now();
    const stat = fs.statSync(filePath);
    const filename = path.basename(filePath);
    const preamble = Buffer.from(
      `--${boundary}\r\n`+
      `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n`+
      `Content-Type: application/octet-stream\r\n\r\n`
    );
    const mid = Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="subjectIds"\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(subjectIds)}\r\n`);
    const epilogue = Buffer.from(`--${boundary}--\r\n`);
    const contentLength = preamble.length + stat.size + mid.length + epilogue.length;

    const options = {
      hostname: 'localhost', port: 3001, path: '/resources/upload', method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': contentLength
      }
    };

    const req = http.request(options, res=>{
      let body=''; res.on('data', c=> body+=c); res.on('end', ()=> resolve({ statusCode: res.statusCode, body }));
    });
    req.on('error', reject);

    req.write(preamble);
    const rs = fs.createReadStream(filePath);
    rs.on('end', ()=>{
      req.write(mid);
      req.write(epilogue);
      req.end();
    });
    rs.pipe(req, { end: false });
  });
}

(async function(){
  try{
    const base = path.join(__dirname, '..', 'data');
    const file = path.join(base, 'sample.txt');
    if (!fs.existsSync(file)) throw new Error('sample file missing: '+file);
    const token = await login('temp.tutor@example.com','password');
    console.log('got token (len)', token.length);
    const subjectIds = [ '98e13e46-c579-4e8d-8fcd-b977d4e4be32' ];
    const res = await uploadFile(token, file, subjectIds);
    console.log('upload result', res.statusCode);
    console.log(res.body);
  }catch(e){ console.error(e); process.exit(1); }
})();

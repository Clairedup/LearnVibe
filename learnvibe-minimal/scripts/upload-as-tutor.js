const fs = require('fs');
const path = require('path');
const fetch = globalThis.fetch || require('node-fetch');
const FormData = globalThis.FormData || require('form-data');

async function main(){
  const base = path.join(__dirname, '..', 'data');
  const filePath = path.join(base, 'sample.txt');
  const sjPath = path.join(base, 'subjectIds.json');
  const loginRes = await fetch('http://localhost:3001/login', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'temp.tutor@example.com', password: 'password' })
  });
  if (!loginRes.ok){
    console.error('login failed', await loginRes.text()); process.exit(1);
  }
  const { token } = await loginRes.json();
  console.log('got token', token.slice(0,30)+"...");

  const fd = new FormData();
  fd.append('file', fs.createReadStream(filePath));
  const subj = fs.readFileSync(sjPath, 'utf8');
  fd.append('subjectIds', subj, { contentType: 'application/json' });

  const uploadRes = await fetch('http://localhost:3001/resources/upload', {
    method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd
  });
  console.log('status', uploadRes.status);
  const text = await uploadRes.text();
  console.log('body', text);
}

main().catch(e=>{ console.error(e); process.exit(1); });

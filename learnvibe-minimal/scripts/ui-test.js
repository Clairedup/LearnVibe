const fs = require('fs');
const path = require('path');
const os = require('os');
const { promisify } = require('util');
const sleep = promisify(setTimeout);
const puppeteer = require('puppeteer-core');

const BASE = process.env.BASE || 'http://localhost:3001';
const DATA_DIR = path.join(__dirname, '..', 'data');
const screenshotsDir = path.join(DATA_DIR, 'ui-screenshots');
if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir, { recursive: true });

function findBrowserExecutable(){
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ];
  for(const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

function base64Decode(s){
  return Buffer.from(s.replace(/-/g,'+').replace(/_/g,'/'), 'base64').toString('utf8');
}

async function multipartUpload(token, filePath, subjectIds){
  // reuse a simple raw multipart POST to /resources/upload
  const http = require('http');
  const boundary = '----TestBoundary' + Date.now();
  const stat = fs.statSync(filePath);
  const preamble = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${path.basename(filePath)}"\r\nContent-Type: application/octet-stream\r\n\r\n`
  );
  const mid = Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="subjectIds"\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(subjectIds)}\r\n`);
  const ep = Buffer.from(`--${boundary}--\r\n`);
  const contentLength = preamble.length + stat.size + mid.length + ep.length;

  const opts = { hostname: 'localhost', port: 3001, path: '/resources/upload', method: 'POST', headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': `multipart/form-data; boundary=${boundary}`,
    'Content-Length': contentLength
  }};

  return new Promise((resolve, reject)=>{
    const req = http.request(opts, res=>{
      let body=''; res.on('data', c=>body+=c); res.on('end', ()=> resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.write(preamble);
    const rs = fs.createReadStream(filePath);
    rs.on('end', ()=>{ req.write(mid); req.write(ep); req.end(); });
    rs.pipe(req, { end: false });
  });
}

(async ()=>{
  const exe = findBrowserExecutable();
  if (!exe){
    console.error('No Chrome/Edge browser found on common Windows paths. Aborting UI test.');
    process.exit(2);
  }
  console.log('Using browser executable:', exe);

  const browser = await puppeteer.launch({ executablePath: exe, headless: false, slowMo: 50, args: ['--no-sandbox','--disable-setuid-sandbox','--disable-gpu'], timeout: 120000, defaultViewport: { width: 1200, height: 800 } });
  const page = await browser.newPage();
  const logs = [];
  page.on('console', msg => logs.push({type: 'console', text: msg.text()}));
  page.on('pageerror', err => logs.push({type: 'pageerror', text: String(err)}));

  try{
    // 1. Tutor signup via UI
    const tutorEmail = `puppeteer.tutor.${Date.now()}@example.com`;
    const tutorPass = 'password';
    await page.goto(BASE + '/login.html', { waitUntil: 'networkidle2' });
  try{ await page.screenshot({ path: path.join(screenshotsDir, 'login-before.png') }); }catch(e){ logs.push({type:'warn', text:'screenshot login-before failed: '+String(e)}); }
    await page.type('#name', 'puppeteer.tutor');
    await page.type('#email', tutorEmail);
    await page.type('#password', tutorPass);
    await page.select('#role', 'tutor');
    // click signup
    await page.click('#signupBtn');
    await page.waitForTimeout(500);
    // dismiss any alert
    try{ await page.waitForEvent('dialog', { timeout: 1000 }).then(d=>d.accept()).catch(()=>{}); }catch(e){}
  try{ await page.screenshot({ path: path.join(screenshotsDir, 'signup-tutor.png') }); }catch(e){ logs.push({type:'warn', text:'screenshot signup-tutor failed: '+String(e)}); }

    // login tutor via UI
    await page.click('#loginBtn');
    // some environments don't trigger a full navigation event reliably; wait for dashboard status element instead
    try{
      await page.waitForSelector('#status', { timeout: 10000 });
    }catch(e){
      // fallback to navigation wait
      try{ await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 }); }catch(_){}
    }
  try{ await page.screenshot({ path: path.join(screenshotsDir, 'dashboard-after-login-tutor.png') }); }catch(e){ logs.push({type:'warn', text:'screenshot dashboard-after-login failed: '+String(e)}); }

    // check token in localStorage
    const token = await page.evaluate(()=> localStorage.getItem('lv_token'));
    if (!token) throw new Error('Token not stored after login');
    logs.push({ type: 'info', text: 'Tutor token length=' + token.length });

    // decode token to get user id
    const body = token.split('.')[1];
    const payload = JSON.parse(Buffer.from(body, 'base64').toString('utf8'));
    const tutorId = payload.sub;
    logs.push({ type: 'info', text: 'Tutor id=' + tutorId });

    // Associate tutor with Math subject via API
    const subjectId = '98e13e46-c579-4e8d-8fcd-b977d4e4be32';
    const assocRes = await page.evaluate(async (BASE, tutorId, subjectId, token)=>{
      const res = await fetch(BASE + '/tutors/' + tutorId, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify({ subjectIds: [ subjectId ] }) });
      return { status: res.status, body: await res.json().catch(()=>null) };
    }, BASE, tutorId, subjectId, token);
    logs.push({ type: 'info', text: 'Associate result: ' + JSON.stringify(assocRes) });

    // reload dashboard to show upload controls
    await page.reload({ waitUntil: 'networkidle2' });
  try{ await page.screenshot({ path: path.join(screenshotsDir, 'dashboard-after-assoc.png') }); }catch(e){ logs.push({type:'warn', text:'screenshot dashboard-after-assoc failed: '+String(e)}); }

    // wait for file input for subject
    const fileSelector = `#file-${subjectId}`;
    await page.waitForSelector(fileSelector, { timeout: 5000 });

    // place sample2.txt file
    const samplePath = path.join(DATA_DIR, 'sample2.txt');
    if (!fs.existsSync(samplePath)) fs.writeFileSync(samplePath, 'Sample2 from puppeteer');

    // upload via UI: set input files and click upload
    const inputHandle = await page.$(fileSelector);
    await inputHandle.uploadFile(samplePath);
    // find the sibling upload button next to this input
    await page.evaluate((subjectId)=>{
      const fileInput = document.getElementById('file-' + subjectId);
      const btn = fileInput && fileInput.nextElementSibling && fileInput.nextElementSibling.nextElementSibling ? fileInput.nextElementSibling.nextElementSibling : fileInput.nextElementSibling;
      if (btn) btn.click();
    }, subjectId);
    // wait a moment for upload
    await page.waitForTimeout(1200);
  try{ await page.screenshot({ path: path.join(screenshotsDir, 'tutor-upload-after.png') }); }catch(e){ logs.push({type:'warn', text:'screenshot tutor-upload-after failed: '+String(e)}); }

    // check API to ensure resource present
    const subjResources = await page.evaluate(async (BASE, subjectId)=>{
      const r = await fetch(BASE + '/subjects/' + subjectId + '/resources');
      return { status: r.status, body: await r.json().catch(()=>null) };
    }, BASE, subjectId);
    logs.push({ type: 'info', text: 'Subjects resources API: ' + JSON.stringify(subjResources) });

    // attempt duplicate upload via UI (click upload again)
    await page.evaluate((subjectId)=>{
      const fileInput = document.getElementById('file-' + subjectId);
      const btn = fileInput && fileInput.nextElementSibling && fileInput.nextElementSibling.nextElementSibling ? fileInput.nextElementSibling.nextElementSibling : fileInput.nextElementSibling;
      if (btn) btn.click();
    }, subjectId);
    await page.waitForTimeout(800);
  try{ await page.screenshot({ path: path.join(screenshotsDir, 'tutor-upload-duplicate.png') }); }catch(e){ logs.push({type:'warn', text:'screenshot tutor-upload-duplicate failed: '+String(e)}); }

    // 2. Create a student via UI and log in
    await page.goto(BASE + '/login.html', { waitUntil: 'networkidle2' });
    const studentEmail = `puppeteer.student.${Date.now()}@example.com`;
    await page.type('#name', 'puppeteer.student');
    await page.type('#email', studentEmail);
    await page.type('#password', 'password');
    await page.select('#role', 'student');
    await page.click('#signupBtn');
    await page.waitForTimeout(500);
    try{ await page.waitForEvent('dialog', { timeout: 1000 }).then(d=>d.accept()).catch(()=>{}); }catch(e){}
    // login as student
    await page.click('#loginBtn');
    await page.waitForNavigation({ waitUntil: 'networkidle2' });
  try{ await page.screenshot({ path: path.join(screenshotsDir, 'dashboard-student.png') }); }catch(e){ logs.push({type:'warn', text:'screenshot dashboard-student failed: '+String(e)}); }

    // as student: check that no upload inputs exist
    const uploadExists = await page.evaluate(()=> !!document.querySelector('input[type=file]'));
    logs.push({ type: 'check', text: 'Student upload input present? ' + uploadExists });

    // verify student can browse subjects and resources via API
    const subsData = await page.evaluate(async (BASE)=>{
      const subs = await (await fetch(BASE + '/subjects')).json();
      const res = [];
      for(const s of subs){
        const tutors = await (await fetch(BASE + '/subjects/' + s.id + '/tutors')).json();
        const resources = await (await fetch(BASE + '/subjects/' + s.id + '/resources')).json();
        res.push({ subject: s, tutors, resources });
      }
      return res;
    }, BASE);
    logs.push({ type: 'info', text: 'Student browse data: ' + JSON.stringify(subsData) });

    // Try API upload as student (expect 403)
    const studentToken = await page.evaluate(()=> localStorage.getItem('lv_token'));
    const attempted = await multipartUpload(studentToken, samplePath, [subjectId]).catch(e=>({ error: String(e) }));
    logs.push({ type: 'info', text: 'Student API upload attempt: ' + JSON.stringify(attempted) });

    // record final screenshot
  try{ await page.screenshot({ path: path.join(screenshotsDir, 'final.png') }); }catch(e){ logs.push({type:'warn', text:'screenshot final failed: '+String(e)}); }

    // Save logs
    fs.writeFileSync(path.join(screenshotsDir, 'ui-test-logs.json'), JSON.stringify(logs, null, 2));

    // Print brief report
    console.log('\nUI test completed. Screenshots and logs written to:', screenshotsDir);
    console.log('Key logs:');
    console.log(logs.slice(-8));

    await browser.close();
    process.exit(0);
  }catch(err){
    console.error('UI test failed:', err);
    try{ await browser.close(); }catch(e){}
    process.exit(1);
  }
})();

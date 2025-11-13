const http = require('http');
const fs = require('fs');
const path = require('path');

const BASE = { host: 'localhost', port: 3001 };
const OUT = path.join(__dirname, '..', 'data', 'ui-logs');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

function reqJson(pathname, method='GET', body=null){
  return new Promise((resolve,reject)=>{
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Accept': 'application/json' };
    if (data) headers['Content-Type']='application/json', headers['Content-Length']=Buffer.byteLength(data);
    const req = http.request({ hostname: BASE.host, port: BASE.port, path: pathname, method, headers }, res=>{
      let b=''; res.on('data', c=> b+=c); res.on('end', ()=>{
        resolve({ statusCode: res.statusCode, body: b });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function multipartUpload(token, filePath, subjectIds){
  return new Promise((resolve,reject)=>{
    const boundary = '----e2eBoundary' + Date.now();
    const stat = fs.statSync(filePath);
    const filename = path.basename(filePath);

    const pre = Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: application/octet-stream\r\n\r\n`);
    const mid = Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="subjectIds"\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(subjectIds)}\r\n`);
    const end = Buffer.from(`--${boundary}--\r\n`);
    const contentLength = pre.length + stat.size + mid.length + end.length;

    const options = { hostname: BASE.host, port: BASE.port, path: '/resources/upload', method: 'POST', headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': `multipart/form-data; boundary=${boundary}`, 'Content-Length': contentLength } };
    const req = http.request(options, res=>{
      let b=''; res.on('data', c=> b+=c); res.on('end', ()=> resolve({ statusCode: res.statusCode, body: b }));
    });
    req.on('error', reject);
    req.write(pre);
    const rs = fs.createReadStream(filePath);
    rs.on('end', ()=>{ req.write(mid); req.write(end); req.end(); });
    rs.pipe(req, { end: false });
  });
}

(async ()=>{
  const logs = [];
  function save(name, obj){
    const p = path.join(OUT, name + '.json');
    fs.writeFileSync(p, JSON.stringify(obj, null, 2), 'utf8');
  }

  try{
    // 0. Snapshot login & dashboard HTML
    const loginHtml = await reqJson('/login.html');
    fs.writeFileSync(path.join(OUT,'login.html'), loginHtml.body,'utf8');
    const dashHtml = await reqJson('/dashboard.html');
    fs.writeFileSync(path.join(OUT,'dashboard.html'), dashHtml.body,'utf8');
    logs.push({ step: 'snapshot_html', loginStatus: loginHtml.statusCode, dashboardStatus: dashHtml.statusCode });

    // 1. Tutor signup & login
    const tEmail = `e2e.tutor+${Date.now()}@example.com`;
    const sEmail = `e2e.student+${Date.now()}@example.com`;
    const passwd = 'password';
    const tutorSignup = await reqJson('/signup','POST',{ name: 'e2e.tutor', email: tEmail, password: passwd, role: 'tutor' });
    save('tutorSignup', tutorSignup);
    const tutorLogin = await reqJson('/login','POST',{ email: tEmail, password: passwd });
    save('tutorLogin', tutorLogin);
    const tutorToken = JSON.parse(tutorLogin.body).token;
    logs.push({ step: 'tutor_auth', tutorToken: !!tutorToken });

    // 2. Student signup & login
    const studentSignup = await reqJson('/signup','POST',{ name: 'e2e.student', email: sEmail, password: passwd, role: 'student' });
    save('studentSignup', studentSignup);
    const studentLogin = await reqJson('/login','POST',{ email: sEmail, password: passwd });
    save('studentLogin', studentLogin);
    const studentToken = JSON.parse(studentLogin.body).token;
    logs.push({ step: 'student_auth', studentToken: !!studentToken });

    // 3. Ensure Math exists and get its id
    const subs = await reqJson('/subjects');
    const subsJ = JSON.parse(subs.body || '[]');
    let math = subsJ.find(s=>s.name==='Math');
    if (!math){
      const created = await reqJson('/subjects','POST',{ name: 'Math' });
      math = JSON.parse(created.body);
    }
    save('subjects', subsJ.concat(math));

    // 4. Tutor associate with Math (PUT /tutors/:id)
    // find tutor id from users listing (match email)
    const users = JSON.parse((await reqJson('/users')).body);
    const tutorUser = users.find(u => u.email === tEmail) || users.find(u => u.role==='tutor');
    const tutorId = tutorUser.id;
    const putRes = await reqJson(`/tutors/${tutorId}`,'PUT',{ subjectIds: [math.id] });
    save('tutorUpdate', putRes);

    // 5. Create sample file and upload as tutor
    const base = path.join(__dirname, '..', 'data');
    if (!fs.existsSync(base)) fs.mkdirSync(base,{ recursive:true });
    const sample = path.join(base, 'e2e_sample.txt');
    fs.writeFileSync(sample, 'E2E sample file ' + Date.now());
    const up1 = await multipartUpload(tutorToken, sample, [math.id]);
    save('tutorUpload1', up1);

    // 6. Duplicate upload (same file)
    const up2 = await multipartUpload(tutorToken, sample, [math.id]);
    save('tutorUploadDuplicate', up2);

    // 7. Student attempts upload (expect forbidden)
    const upStudent = await multipartUpload(studentToken, sample, [math.id]);
    save('studentUploadAttempt', upStudent);

    // 8. Verify browsing as student: GET /subjects/:id/resources and /tutors/:id/resources
    const subjResources = await reqJson(`/subjects/${math.id}/resources`);
    save('subjectResources', subjResources);
    const tutorResources = await reqJson(`/tutors/${tutorId}/resources`);
    save('tutorResources', tutorResources);

    // 9. Snapshot API states
    const health = await reqJson('/health'); save('health', health);
    const usersAll = await reqJson('/users'); save('users', usersAll);

    // Write summary
    const summary = {
      steps: logs,
      tutorSignup: tutorSignup,
      tutorLogin: tutorLogin,
      studentSignup: studentSignup,
      studentLogin: studentLogin,
      upload1: up1,
      uploadDuplicate: up2,
      studentUploadAttempt: upStudent,
      subjectResources: subjResources,
      tutorResources: tutorResources
    };
    fs.writeFileSync(path.join(OUT,'e2e-summary.json'), JSON.stringify(summary,null,2));
    console.log('E2E test finished; logs in', OUT);
    process.exit(0);
  }catch(e){
    console.error('E2E failed', e);
    fs.writeFileSync(path.join(OUT,'e2e-error.txt'), String(e));
    process.exit(1);
  }
})();

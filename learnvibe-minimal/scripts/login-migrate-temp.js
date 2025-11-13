const fetch = require('node-fetch');
(async()=>{
  try{
    const res = await fetch('http://localhost:3001/login', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({ email: 'temp.tutor@example.com', password: 'password' }) });
    const text = await res.text();
    console.log('status', res.status);
    console.log(text);
  }catch(e){ console.error(e); process.exit(1); }
})();

const axios = require('axios');

async function run(){
  const base = process.env.API_BASE || 'http://localhost:3000/api/v1';
  const token = process.env.ADMIN_TOKEN;
  if (!token){ console.error('Please set ADMIN_TOKEN env var'); process.exit(2); }
  try{
    const res = await axios.post(`${base}/admin/run-video-worker`, {}, { headers: { Authorization: `Bearer ${token}` } });
    console.log('Response:', res.data);
  }catch(e){
    if (e.response) console.error('Error response:', e.response.status, e.response.data);
    else console.error('Request failed', e.message);
  }
}

run();

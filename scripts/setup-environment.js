const fs = require('fs');
const path = require('path');

function ensureDirs(){
  const dirs = [path.join(process.cwd(), 'uploads'), path.join(process.cwd(), 'storage'), path.join(process.cwd(), 'storage','watermarked')];
  dirs.forEach(d=>{ if (!fs.existsSync(d)){ fs.mkdirSync(d, { recursive: true }); console.log('created', d); } else { console.log('exists', d); } });
}

function ensureEnv(){
  const example = path.join(process.cwd(), '.env.example');
  const local = path.join(process.cwd(), '.env.local');
  const dotenv = path.join(process.cwd(), '.env');
  if (!fs.existsSync(local)){
    const src = fs.existsSync(dotenv) ? dotenv : (fs.existsSync(example) ? example : null);
    if (src){
      const data = fs.readFileSync(src, 'utf8');
      fs.writeFileSync(local, data);
      console.log('created .env.local from', src);
    } else {
      fs.writeFileSync(local, ''); console.log('created empty .env.local');
    }
  } else console.log('.env.local exists');

  // Check for required secrets in .env.local (simple text search)
  const content = fs.readFileSync(local,'utf8');
  const required = ['JWT_SECRET','DATA_ENCRYPTION_KEY','REDIS_URL','FFMPEG_PATH','WATERMARK_FONT','SMTP_HOST','SMTP_USER','SMTP_PASS','STRIPE_SECRET'];
  const missing = required.filter(k=> !new RegExp('^'+k+'=', 'm').test(content));
  if (missing.length>0){
    console.warn('Missing env vars in .env.local (placeholders recommended):', missing.join(', '));
    console.warn('Please fill them in before running workers in production. See .env.example for guidance.');
  } else console.log('All required env keys appear present in .env.local (basic check)');
}

async function main(){
  ensureDirs();
  ensureEnv();
}

main().catch(e=>{ console.error('setup-environment failed', e && e.stack || e); process.exit(1); });

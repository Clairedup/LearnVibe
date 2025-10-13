#!/usr/bin/env node
const { cleanupMultipart } = require('../jobs/cleanupMultipart');
(async ()=>{
  try{
    const res = await cleanupMultipart();
    console.log('cleanupMultipart result', res);
    process.exit(0);
  }catch(e){ console.error(e); process.exit(2); }
})();

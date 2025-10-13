#!/usr/bin/env node
const { cleanupMultipart } = require('../jobs/cleanupMultipart');
(async ()=>{
  try{
    const res = await cleanupMultipart();
  // cleanupMultipart result (log removed)
    process.exit(0);
  }catch(e){ console.error(e); process.exit(2); }
})();

#!/usr/bin/env node
const worker = require('../workers/videoWatermarkWorker');

(async ()=>{
  try{
    const processed = await worker.runOnce({ dryRun: process.env.NODE_ENV === 'test' || process.env.SKIP_FFMPEG === '1' });
  // Processed links (log removed)
    process.exit(0);
  }catch(e){
    console.error('Worker failed', e);
    process.exit(2);
  }
})();

#!/usr/bin/env node
const worker = require('../workers/videoWatermarkWorker');

(async ()=>{
  try{
    const processed = await worker.runOnce({ dryRun: process.env.NODE_ENV === 'test' || process.env.SKIP_FFMPEG === '1' });
    console.log('Processed', processed.length, 'links');
    process.exit(0);
  }catch(e){
    console.error('Worker failed', e);
    process.exit(2);
  }
})();

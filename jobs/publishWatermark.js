const { processJob } = require('../workers/watermarkWorker');
const Queue = require('bull');

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

async function publish(contentId, filePath){
  if (process.env.CREATE_QUEUES === 'true'){
    const q = new Queue('watermark', redisUrl);
    await q.add({ contentId, filePath });
    await q.close();
    return { queued: true };
  }
  // fallback: call processor directly (synchronous)
  try{
    const res = await processJob({ contentId, filePath });
    return { queued: false, res };
  }catch(e){
    console.error('publishWatermark failed', e);
    return { error: e.message };
  }
}

module.exports = { publish };

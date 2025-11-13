const { createQueue } = require('../lib/queues');
const { processJob } = require('../workers/watermarkWorker');
const logger = require('../lib/logger');

const queueName = process.env.WATERMARK_QUEUE_NAME || 'watermark';

async function publish(contentId, filePath){
  if (process.env.CREATE_QUEUES === 'true'){
    try{
      const q = createQueue(queueName);
      await q.add({ contentId, filePath });
      logger.info('publish: enqueued watermark job', contentId, filePath);
      return { queued: true };
    }catch(e){
      logger.error('publish enqueue failed', e && e.message || e);
    }
  }
  // fallback synchronous processing (best-effort)
  try{ const res = await processJob({ contentId, filePath }); return { queued: false, res }; }catch(err){ logger.error('publish sync fallback failed', err && err.message || err); return { error: err.message || 'failed' }; }
}

module.exports = { publish };

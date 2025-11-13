const { createQueue } = require('../lib/queues');
const workerLogger = require('../lib/workerLogger');
const logger = workerLogger('publish');
const path = require('path');
const fs = require('fs');
const models = require('../models');
const { UploadLog, Content } = models;

const queueName = process.env.PUBLISH_QUEUE_NAME || 'publish';

function startWorker(){
  if (process.env.CREATE_QUEUES !== 'true'){
    logger.info('publish worker not started because CREATE_QUEUES !== true');
    return null;
  }
  const q = createQueue(queueName);
  q.process(async (job) => {
    const data = job.data || {};
    logger.info('publish: processing job', data);
    try{
      // Example job: { contentId, publishData }
      const { contentId, publishData } = data;
      if (!contentId) throw new Error('missing contentId');
      const content = await Content.findByPk(contentId);
      if (!content) throw new Error('content_not_found');

      // perform publish steps (placeholder)
      content.publishedAt = new Date();
      content.status = 'published';
      await content.save();

      await UploadLog.create({ file_id: null, user_id: content.user_id, action: 'content_published', details: { contentId } });
      logger.info('publish: completed', contentId);
      return { ok: true };
    }catch(e){
      logger.error('publish: failed', e && e.message || e);
      throw e;
    }
  });

  q.on('completed', (job) => logger.info('publish job completed', job.id));
  q.on('failed', (job, err) => logger.error('publish job failed', job.id, err && err.message));
  logger.info('publish worker started on queue', queueName);
  return q;
}

module.exports = { startWorker };

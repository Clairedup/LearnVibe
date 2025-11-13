const Queue = require('bull');
const path = require('path');
const fs = require('fs');
const { applyPdfWatermark, applyVideoWatermark } = require('../services/watermark');
const models = require('../models');
const { File, UploadLog, Content } = models;
const Sequelize = models.Sequelize;
const baseLogger = require('../lib/logger');
const workerLogger = require('../lib/workerLogger');
const logger = workerLogger('watermark');

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
const queueName = process.env.WATERMARK_QUEUE_NAME || 'watermark';

async function processJob(job){
  const data = job && job.data ? job.data : job;
  const { contentId, filePath } = data || {};
  logger.info('watermark: processJob start', contentId, filePath);
  try{
    // Determine filename
    const filename = filePath ? path.basename(filePath) : null;

    // Try to find File record by filename or contentId
    let f = null;
    if (filename){
      f = await File.findOne({ where: { filename } });
    }
    if (!f && contentId){
      f = await File.findByPk(contentId);
    }
    if (!f){
      logger.error('watermark: file record not found', filename, contentId);
      // Tests expect a specific error string for missing files
      throw new Error('file_missing');
    }

    const ext = path.extname(f.filename).toLowerCase();
    const storageDir = path.join(process.cwd(), 'storage', 'watermarked');
    fs.mkdirSync(storageDir, { recursive: true });
    const outName = `${f.id}-${f.filename}`;
    const outPath = path.join(storageDir, outName);

    const inPath = path.isAbsolute(f.file_path) ? f.file_path : path.join(process.cwd(), f.file_path.replace(/^\//, ''));

    const watermarkText = `${f.user_id || ''}`;
    if (ext === '.pdf'){
      await applyPdfWatermark(inPath, outPath, watermarkText);
    }else{
      await applyVideoWatermark(inPath, outPath, watermarkText);
    }

    await UploadLog.create({ file_id: f.id, user_id: f.user_id, action: 'watermark_processed', details: { outPath } });
    logger.info('watermark: processed', outPath);

    // Update Content if contentId provided
    if (contentId){
      try{
        const content = await Content.findByPk(contentId);
        if (content){
          content.link = `/uploads/watermarked/${outName}`;
          content.status = 'approved';
          await content.save();
        }
      }catch(e){ logger.error('watermark: failed updating content', e && e.message || e); }
    }

    return outPath;
  }catch(e){ logger.error('watermark: processJob failed', e && e.stack || e); throw e; }
}

function startWorker(){
  if (process.env.CREATE_QUEUES !== 'true'){
    logger.info('watermark worker not started because CREATE_QUEUES !== true');
    return null;
  }
  const q = new Queue(queueName, redisUrl);
  q.process(async (job) => {
    try{ return await processJob(job); }catch(e){ logger.error('watermark job error', e && e.message || e); throw e; }
  });
  q.on('completed', (job) => logger.info('watermark job completed', job.id));
  q.on('failed', (job, err) => logger.error('watermark job failed', job.id, err && err.message));
  logger.info('watermark worker started on queue', queueName);
  return q;
}

module.exports = { startWorker, processJob };

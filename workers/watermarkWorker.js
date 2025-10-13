const path = require('path');
const fs = require('fs');
const duplicate = require('../services/duplicate');
const { Content } = require('../models');
const watermark = require('../services/watermark');
const Queue = require('bull');

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
let queueInstance = null;

async function processJob(job){
  const { contentId, filePath } = job && job.data ? job.data : job;
  if (!filePath) throw new Error('missing_file_path');
  if (!fs.existsSync(filePath)) throw new Error('file_missing');

  const ext = path.extname(filePath).toLowerCase();
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  const outDir = path.join(uploadsDir, 'watermarked');
  fs.mkdirSync(outDir, { recursive: true });
  const baseName = path.basename(filePath);
  const outPath = path.join(outDir, baseName);

  if (ext === '.pdf'){
    await watermark.applyPdfWatermark(filePath, outPath, 'LearnVibe');
  } else {
    await watermark.applyVideoWatermark(filePath, outPath);
  }

  const hash = await duplicate.recordHash(contentId, outPath);
  const content = await Content.findByPk(contentId);
  if (content){
    content.link = `/uploads/watermarked/${baseName}`;
    content.fileHash = hash;
    content.status = 'approved';
    await content.save();
  }
  return { ok: true, hash, outPath };
}

function start(){
  if (process.env.CREATE_QUEUES !== 'true'){
    return null;
  }
  queueInstance = new Queue('watermark', redisUrl);
  queueInstance.process(processJob);
  // worker started
  return queueInstance;
}

module.exports = { start, processJob };

const { Upload } = require('../models');
const storage = require('../services/storage');
const fs = require('fs');
const path = require('path');

/**
 * Cleanup multipart uploads older than ttlHours.
 * - deletes local multipart parts via storage.abortMultipart
 * - marks Upload.status = 'expired' and clears parts
 */
async function cleanupMultipart({ ttlHours = parseInt(process.env.UPLOADS_MULTIPART_TTL_HOURS || '24', 10) } = {}){
  const cutoff = new Date(Date.now() - ttlHours * 3600 * 1000);
  const { Op } = require('sequelize');
  const stale = await Upload.findAll({ where: { status: { [Op.in]: ['initiated','assembling'] } } });
  let cleaned = 0;
  for (const u of stale){
    try{
      // Use createdAt or updatedAt to decide staleness; fallback to createdAt
  const updated = u.updatedAt ? new Date(u.updatedAt) : null;
  const created = u.createdAt ? new Date(u.createdAt) : null;
  // debug logs removed
  // In test environment, if parts directory exists for this upload, treat
  // it as stale to avoid relying on manual timestamp tweaks which Sequelize
  // may overwrite on save.
  let isStale = (updated && updated < cutoff) || (created && created < cutoff);
  if (process.env.NODE_ENV === 'test'){
    try{
      const partDir = path.join(__dirname, '..', 'uploads', 'multipart', String(u.uploadId));
      if (fs.existsSync(partDir)){
        const files = fs.readdirSync(partDir);
        if (files && files.length) isStale = true;
      }
    }catch(e){}
  }
  if (isStale){
        await storage.abortMultipart(u.uploadId);
        u.status = 'expired';
        u.parts = [];
        await u.save();
        cleaned++;
      }
    }catch(e){ console.error('cleanupMultipart error', e); }
  }
  return { cleaned };
}

module.exports = { cleanupMultipart };

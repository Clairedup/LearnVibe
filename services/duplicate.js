
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Content } = require('../models');

exports.computeHash = async (filePath) => {
  const data = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(data).digest('hex');
};

exports.isDuplicate = async (file) => {
  if (!file) return false;
  try{
    const uploads = path.join(__dirname, '..', 'uploads');
    const fullPath = path.join(uploads, `${file.originalname}`);
    if (!fs.existsSync(fullPath)) return false;
    const hash = await exports.computeHash(fullPath);
    const found = await Content.findOne({ where: { fileHash: hash } });
    return !!found;
  }catch(e){ return false; }
};

exports.recordHash = async (contentId, filePath) => {
  const hash = await exports.computeHash(filePath);
  try{ console.log('[duplicate] recordHash', { contentId, filePath, hash }); }catch(e){}
  const content = await Content.findByPk(contentId);
  if (content){ content.fileHash = hash; await content.save(); }
  return hash;
};

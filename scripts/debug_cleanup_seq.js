const { Upload, sequelize } = require('../models');
const fs = require('fs');
const path = require('path');
(async ()=>{
  await sequelize.sync({ force: true });
  const uploadId = `cleanup-test-${Date.now()}`;
  const partDir = path.join(__dirname, '..', 'uploads', 'multipart', uploadId);
  fs.mkdirSync(partDir, { recursive: true });
  fs.writeFileSync(path.join(partDir, '1'), 'p');
  const old = await Upload.create({ uploadId, key: 'c.txt', userId: '1', filename: 'c.txt', status: 'initiated', parts: [] });
  const twoDays = new Date(Date.now() - 2 * 24 * 3600 * 1000);
  console.log('before set', old.createdAt, old.updatedAt);
  old.updatedAt = twoDays; old.createdAt = twoDays; await old.save();
  const reloaded = await Upload.findOne({ where: { uploadId } });
  console.log('after save db values', reloaded.createdAt, reloaded.updatedAt);
  process.exit(0);
})();
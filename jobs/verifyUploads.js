const fs = require('fs');
const path = require('path');
const { Content } = require('../models');
const { computeFileHash } = require('../services/fileHash');

async function runOnce(){
  const items = await Content.findAll({ where: { fileHash: { [require('sequelize').Op.ne]: null } } });
  const results = [];
  for (const c of items){
    try{
      const p = path.join(process.cwd(), c.link.replace(/^[\/]/,''));
      const exists = fs.existsSync(p);
      let ok = false;
      if (exists){
        const h = await computeFileHash(p);
        ok = (h === c.fileHash);
      }
      results.push({ id: c.id, exists, ok, path: p });
    }catch(e){ results.push({ id: c.id, error: e.message }); }
  }
  // write a report to logs
  try{ const logPath = path.join(process.cwd(),'logs','actions.log'); if (!fs.existsSync(path.dirname(logPath))) fs.mkdirSync(path.dirname(logPath), { recursive: true }); fs.appendFileSync(logPath, `[${new Date().toISOString()}] verifyUploads: ${JSON.stringify(results)}\n`) }catch(e){}
  return results;
}

module.exports = { runOnce };

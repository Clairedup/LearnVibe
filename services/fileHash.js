const crypto = require('crypto');
const fs = require('fs');

exports.computeFileHash = function(filePath){
  return new Promise((resolve, reject) => {
    try{
      const hash = crypto.createHash('sha256');
      const rs = fs.createReadStream(filePath);
      rs.on('data', chunk => hash.update(chunk));
      rs.on('end', () => resolve(hash.digest('hex')));
      rs.on('error', e => reject(e));
    }catch(e){ reject(e); }
  });
}

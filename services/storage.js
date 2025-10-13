const fs = require('fs');
const path = require('path');
const mime = require('mime-types');
let s3impl = null;
try{ s3impl = require('./storage.s3'); }catch(e){ s3impl = null }

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const s3Enabled = !!(s3impl && process.env.AWS_S3_BUCKET);

async function presignUpload(key, expiresIn = 900){
  if (s3Enabled) return s3impl.presignPut(key, expiresIn);
  // local fallback returns a path where client can PUT with simple HTTP server or post to server
  return `/uploads/${key}`;
}

async function createMultipart(key){
  if (s3Enabled && s3impl.createMultipart) return s3impl.createMultipart(key);
  // local fallback: return a pseudo-uploadId and instruct client to upload parts to /uploads/multipart/<uploadId>/<part>
  const uploadId = `local-${Date.now()}-${Math.round(Math.random()*1e6)}`;
  return uploadId;
}

async function presignPart(key, uploadId, partNumber, expiresIn = 900){
  if (s3Enabled && s3impl.presignPart) return s3impl.presignPart(key, uploadId, partNumber, expiresIn);
  // local fallback: return path the client can PUT to (server must accept these requests)
  return `/uploads/multipart/${uploadId}/${partNumber}`;
}

async function completeMultipart(key, uploadId, parts, opts = {}){
  if (s3Enabled && s3impl.completeMultipart) return s3impl.completeMultipart(key, uploadId, parts, opts);
  // local fallback: assemble parts from uploads/multipart/<uploadId> into uploads/<key>
  const partDir = path.join(uploadsDir, 'multipart', uploadId);
  const dest = path.join(uploadsDir, key);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const writeStream = fs.createWriteStream(dest);
  let total = 0;
  for (const p of parts){
    const partPath = path.join(partDir, String(p.partNumber));
    if (!fs.existsSync(partPath)) throw new Error('missing_part_' + p.partNumber);
    const buf = fs.readFileSync(partPath);
    total += buf.length;
    if (opts.maxSize && total > opts.maxSize) throw new Error('assembled_too_large');
    writeStream.write(buf);
  }
  writeStream.end();
  // return a promise that resolves when the file has been fully written
  await new Promise((resolve, reject) => {
    writeStream.on('finish', resolve);
    writeStream.on('error', reject);
  });
  return `/uploads/${key}`;
}

async function abortMultipart(uploadId){
  if (s3Enabled && s3impl.abortMultipart) return s3impl.abortMultipart(uploadId);
  // local fallback: delete uploads/multipart/<uploadId> directory
  const partDir = path.join(uploadsDir, 'multipart', uploadId);
  try{
    if (fs.existsSync(partDir)){
      const files = fs.readdirSync(partDir);
      for (const f of files) fs.unlinkSync(path.join(partDir, f));
      fs.rmdirSync(partDir);
    }
  }catch(e){ /* ignore non-fatal */ }
  return true;
}

async function uploadBuffer(key, buffer, contentType){
  if (s3Enabled && s3impl.uploadBuffer) return s3impl.uploadBuffer(key, buffer, contentType);
  const p = path.join(uploadsDir, key);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, buffer);
  return `/uploads/${key}`;
}

async function getSignedDownloadUrl(key, expires = 60*60){
  if (s3Enabled && s3impl.getSignedDownloadUrl) return s3impl.getSignedDownloadUrl(key, expires);
  return `/uploads/${key}`;
}

async function saveFile(file, opts = {}){
  if (!file) throw new Error('no_file');
  const key = `${Date.now()}_${file.originalname || file.filename}`;
  if (s3Enabled){
    // production: client uploads directly to S3 using presigned URL
    return { key, url: `s3://${process.env.AWS_S3_BUCKET}/${key}` };
  }
  const dest = path.join(uploadsDir, key);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.renameSync(file.path, dest);
  return { key, url: `/uploads/${key}` };
}

module.exports = { presignUpload, createMultipart, presignPart, completeMultipart, abortMultipart, uploadBuffer, getSignedDownloadUrl, saveFile, s3Enabled };

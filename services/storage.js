const path = require('path');
const fs = require('fs');
const mime = require('mime-types');

const S3_ENABLED = !!process.env.AWS_S3_BUCKET && !!process.env.AWS_REGION && !!process.env.AWS_ACCESS_KEY_ID;

if (S3_ENABLED){
  const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
  const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
  const s3 = new S3Client({ region: process.env.AWS_REGION });

  async function uploadBuffer(key, buffer, contentType){
    const params = { Bucket: process.env.AWS_S3_BUCKET, Key: key, Body: buffer, ContentType: contentType || 'application/octet-stream' };
    await s3.send(new PutObjectCommand(params));
    return `s3://${process.env.AWS_S3_BUCKET}/${key}`;
  }

  async function getSignedDownloadUrl(key, expires = 60*60){
    const cmd = new GetObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: key });
    return await getSignedUrl(s3, cmd, { expiresIn: expires });
  }

  module.exports = { uploadBuffer, getSignedDownloadUrl, s3Enabled: true };
} else {
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  async function uploadBuffer(key, buffer){
    const p = path.join(uploadsDir, key);
    fs.writeFileSync(p, buffer);
    return `/uploads/${key}`;
  }
  async function getSignedDownloadUrl(key){
    // when local, return the static path
    return `/uploads/${key}`;
  }
  module.exports = { uploadBuffer, getSignedDownloadUrl, s3Enabled: false };
}

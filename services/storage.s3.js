const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const stream = require('stream');
const { CreateMultipartUploadCommand, UploadPartCommand, CompleteMultipartUploadCommand, AbortMultipartUploadCommand } = require('@aws-sdk/client-s3');

function createClient(){
  return new S3Client({ region: process.env.AWS_REGION });
}

async function presignPut(key, expiresIn = 900){
  const client = createClient();
  const bucket = process.env.AWS_S3_BUCKET;
  const cmd = new PutObjectCommand({ Bucket: bucket, Key: key });
  return getSignedUrl(client, cmd, { expiresIn });
}

async function createMultipart(key){
  const client = createClient();
  const bucket = process.env.AWS_S3_BUCKET;
  const cmd = new CreateMultipartUploadCommand({ Bucket: bucket, Key: key });
  const res = await client.send(cmd);
  return res.UploadId;
}

async function presignPart(key, uploadId, partNumber, expiresIn = 900){
  const client = createClient();
  const bucket = process.env.AWS_S3_BUCKET;
  const cmd = new UploadPartCommand({ Bucket: bucket, Key: key, PartNumber: partNumber, UploadId: uploadId });
  return getSignedUrl(client, cmd, { expiresIn });
}

async function completeMultipart(key, uploadId, parts){
  const client = createClient();
  const bucket = process.env.AWS_S3_BUCKET;
  const cmd = new CompleteMultipartUploadCommand({ Bucket: bucket, Key: key, UploadId: uploadId, MultipartUpload: { Parts: parts } });
  return client.send(cmd);
}

async function getObjectStream(key){
  const client = createClient();
  const bucket = process.env.AWS_S3_BUCKET;
  const cmd = new GetObjectCommand({ Bucket: bucket, Key: key });
  const res = await client.send(cmd);
  return res.Body; // stream
}

module.exports = { presignPut, getObjectStream };
// Optional validation hooks (no-ops here, implement per-project policies)
module.exports.validatePartSize = async function(partSize){
  // Example: enforce min part size except final part (S3 min 5MB)
  if (partSize && partSize < 5 * 1024 * 1024) throw new Error('part_too_small');
  return true;
};
module.exports.validateTotalSize = async function(totalSize, maxSize){
  if (typeof totalSize === 'number' && typeof maxSize === 'number' && totalSize > maxSize) throw new Error('file_too_large');
  return true;
};

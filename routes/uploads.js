const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Upload, Content } = require('../models');
const duplicate = require('../services/duplicate');
const storage = require('../services/storage');
const auth = require('../middleware/auth');
const { computeFileHash } = require('../services/fileHash');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const multerStorage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, uploadsDir); },
  filename: function (req, file, cb) { cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9_.-]/g,'_')}`); }
});
const upload = multer({ storage: multerStorage, limits: { fileSize: parseInt(process.env.MAX_UPLOAD_SIZE || '104857600') } });

router.post('/', upload.single('file'), async (req, res) => {
  try{
    if (!req.file) return res.status(400).json({ error: 'missing_file' });
    const filePath = req.file.path;
    const hash = await computeFileHash(filePath);
    // check if content with same fileHash exists
    const existing = await Content.findOne({ where: { fileHash: hash } });
    if (existing) {
      // remove uploaded duplicate file to avoid storage duplication
      try{ fs.unlinkSync(filePath) }catch(e){}
      return res.status(200).json({ ok: true, duplicate: true, content: existing });
    }
    // otherwise create content record placeholder
    const title = req.body.title || req.file.originalname;
    const content = await Content.create({ title, contentType: req.file.mimetype, link: `/uploads/${path.basename(filePath)}`, fileHash: hash, subjectId: req.body.subjectId || null });
    // track upload record
    await Upload.create({ key: path.basename(filePath), userId: req.body.userId || null, filename: req.file.originalname, contentType: req.file.mimetype, totalSize: req.file.size, status: 'completed' });
    return res.json({ ok: true, content });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'upload_failed' }); }
});

// Presign a single-file upload (local fallback returns /uploads/<key>)
router.post('/presign', async (req, res) => {
  try{
    const { filename, contentType, size } = req.body || {};
    if (!filename) return res.status(400).json({ error: 'missing filename' });
    const key = `${Date.now()}_${filename.replace(/[^a-zA-Z0-9_.-]/g,'_')}`;
    const url = await storage.presignUpload(key);
    // create an Upload record in DB if available
    try{ await Upload.create({ uploadId: null, key, userId: (req.user && String(req.user.id)) || null, filename, contentType: contentType || null, totalSize: size || null, status: 'presigned' }); }catch(e){}
    return res.json({ url, key });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'presign_failed' }); }
});

// Accept direct PUTs to store uploaded bytes (local presign targets)
router.put('/:key', async (req, res) => {
  try{
    const key = req.params.key;
    const dest = path.join(uploadsDir, key);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const ws = fs.createWriteStream(dest);
    req.pipe(ws);
    ws.on('finish', async () => {
      try{
        // After write completes, compute hash and try to detect duplicates
        let linkedContent = null;
        try{
          const hash = await duplicate.computeHash(dest);
          linkedContent = await Content.findOne({ where: { fileHash: hash } });
        }catch(e){ /* non-fatal */ }

        // Update Upload record if present
        try{
          const up = await Upload.findOne({ where: { key } });
          if (up){
            if (linkedContent){
              up.contentId = String(linkedContent.id);
            }
            up.status = 'completed';
            await up.save();
          }
        }catch(e){ console.error('upload record update failed', e); }

        return res.json({ ok: true, url: `/uploads/${key}`, duplicate: !!linkedContent, content: linkedContent || null });
      }catch(e){ console.error('post-write processing failed', e); return res.status(500).json({ error: 'post_write_failed' }); }
    });
    ws.on('error', e => { console.error('write failed', e); res.status(500).json({ error: 'write_failed' }); });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'put_failed' }); }
});

// Multipart init -> returns uploadId and key
router.post('/multipart/init', async (req, res) => {
  try{
    const { filename } = req.body || {};
    if (!filename) return res.status(400).json({ error: 'missing filename' });
    const key = `${Date.now()}_${filename.replace(/[^a-zA-Z0-9_.-]/g,'_')}`;
    const uploadId = await storage.createMultipart(key);
    // create Upload record
    try{ await Upload.create({ uploadId, key, userId: (req.user && String(req.user.id)) || null, filename, contentType: req.body.contentType || null, totalSize: req.body.totalSize || null, status: 'initiated', parts: [] }); }catch(e){}
    return res.json({ uploadId, key });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'init_failed' }); }
});

// Presign a multipart part
router.post('/multipart/:uploadId/part', async (req, res) => {
  try{
    const { key, partNumber, partSize } = req.body || {};
    if (!key || !partNumber) return res.status(400).json({ error: 'missing' });
    const url = await storage.presignPart(key, req.params.uploadId, partNumber);
    return res.json({ url });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'presign_part_failed' }); }
});

// Accept uploaded part (local fallback writes to uploads/multipart/<uploadId>/<partNumber>)
router.put('/multipart/:uploadId/:partNumber', async (req, res) => {
  try{
    const uploadId = req.params.uploadId;
    const partNumber = req.params.partNumber;
    const partDir = path.join(uploadsDir, 'multipart', uploadId);
    fs.mkdirSync(partDir, { recursive: true });
    const dest = path.join(partDir, String(partNumber));
    const ws = fs.createWriteStream(dest);
    req.pipe(ws);
    ws.on('finish', () => res.json({ ok: true }));
    ws.on('error', e => { console.error('write part failed', e); res.status(500).json({ error: 'write_failed' }); });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'put_part_failed' }); }
});

// Complete multipart: assemble parts -> returns assembled url and may create Content
router.post('/multipart/:uploadId/complete', async (req, res) => {
  try{
    const uploadId = req.params.uploadId;
    const { key, parts } = req.body || {};
    if (!key || !parts) return res.status(400).json({ error: 'missing' });
    const url = await storage.completeMultipart(key, uploadId, parts, {});
    // try to create Content and update Upload record
    try{
      const content = await Content.create({ title: key, link: url });
      try{ const up = await Upload.findOne({ where: { uploadId } }); if (up){ up.contentId = content.id; up.status = 'completed'; await up.save(); } }catch(e){}
    }catch(e){ /* ignore content/db failures for local fallback */ }
    return res.json({ url });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'complete_failed' }); }
});

// Abort multipart: only owner or admin may abort
router.post('/multipart/:uploadId/abort', auth.authenticate, async (req, res) => {
  try{
    const uploadId = req.params.uploadId;
    const up = await Upload.findOne({ where: { uploadId } });
    if (!up) return res.status(404).json({ error: 'not_found' });
    const isOwner = String(req.user && req.user.id) === String(up.userId);
    if (!isOwner && req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
    await storage.abortMultipart(uploadId);
    up.status = 'aborted'; await up.save();
    return res.json({ ok: true });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'abort_failed' }); }
});

module.exports = router;
// end of uploads router

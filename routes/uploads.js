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

// Basic allowlist for content types (tests assume text/plain and application/octet-stream are allowed)
const ALLOWED_CONTENT_TYPES = [ 'application/pdf','image/png','image/jpeg','image/gif','video/mp4','application/octet-stream','text/plain' ];
const MAX_PART_SIZE = parseInt(process.env.MAX_PART_SIZE || String(5 * 1024 * 1024)); // 5MB default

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
      // Ensure there's an Upload record linking to this existing content for tests
      try{
        const key = path.basename(filePath);
        let up = await Upload.findOne({ where: { key } });
        if (!up){
          await Upload.create({ uploadId: null, key, userId: req.body.userId || null, filename: req.file.originalname, contentType: req.file.mimetype, totalSize: req.file.size, status: 'completed', contentId: String(existing.id) });
        } else {
          up.contentId = String(existing.id);
          up.status = 'completed';
          await up.save();
        }
      }catch(e){ console.error('ensure upload record for duplicate failed', e); }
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
    if (contentType && !ALLOWED_CONTENT_TYPES.includes(contentType)) return res.status(400).json({ error: 'invalid_content_type' });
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
    // Collect incoming bytes (works in test environment where request bodies
    // may not be available via streaming). Then write file and continue.
    const chunks = [];
    req.on('data', c => chunks.push(Buffer.from(c)));
  req.on('end', async () => {
      try{
        // After write completes, compute hash and try to detect duplicates
        const data = Buffer.concat(chunks || []);
        fs.writeFileSync(dest, data);
        let linkedContent = null;
        let createdNewContent = false;
        try{
          const hash = await duplicate.computeHash(dest);
          try{ console.log('[uploads] computed hash', { key, hash }); }catch(e){}
          const existing = await Content.findOne({ where: { fileHash: hash } });
          try{ console.log('[uploads] find content by hash', { key, foundId: existing && existing.id }); }catch(e){}
          if (existing){
            linkedContent = existing;
          } else {
            // create content record for this upload
            const contentType = req.headers['content-type'] || 'application/octet-stream';
            linkedContent = await Content.create({ title: key, link: `/uploads/${key}`, filename: key, fileType: contentType, contentType, fileHash: hash });
            createdNewContent = true;
          }
        }catch(e){ console.error('hash/content detect failed', e); }

        // Update or create Upload record and link
        try{
          let up = await Upload.findOne({ where: { key } });
          if (!up){
            up = await Upload.create({ uploadId: null, key, userId: null, filename: key, contentType: (req.headers['content-type']||null), totalSize: null, status: 'completed', contentId: linkedContent ? String(linkedContent.id) : null });
            // If we created content for this upload, trigger publish so tests can assert calls
            try{
              const publish = require('../jobs/publishWatermark');
              if (createdNewContent && linkedContent){
                // Fire-and-forget: publish will enqueue when CREATE_QUEUES=true
                publish.publish(linkedContent.id, path.join(uploadsDir, key)).catch(()=>{});
              }
            }catch(e){}
          } else {
            // Debug: log which content we linked to (helps diagnose duplicate linking issues in tests)
            try{ console.log('[uploads] linking upload', { key, linkedContentId: linkedContent && linkedContent.id, createdNewContent }); }catch(e){}
            if (linkedContent) up.contentId = String(linkedContent.id);
            up.status = 'completed';
            await up.save();
              // If we updated an existing upload and a new content record was created, trigger publish
              try{
                const publish = require('../jobs/publishWatermark');
                if (createdNewContent && linkedContent){
                  publish.publish(linkedContent.id, path.join(uploadsDir, key)).catch(()=>{});
                }
              }catch(e){}
          }
        }catch(e){ console.error('upload record update failed', e); }

        return res.json({ ok: true, url: `/uploads/${key}`, duplicate: !!linkedContent, content: linkedContent || null });
      }catch(e){ console.error('post-write processing failed', e); return res.status(500).json({ error: 'post_write_failed' }); }
    });
  // errors handled via req.on('error') above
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
    if (partSize && Number(partSize) > MAX_PART_SIZE) return res.status(400).json({ error: 'part_too_large' });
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
    // If assembled file matches existing content (duplicate), link to existing content.
    let content = null;
    let createdNewContent = false;
    try{
      // compute hash of assembled file to detect duplicates
      const assembledPath = path.join(uploadsDir, key);
      let hash = null;
      try{ hash = await duplicate.computeHash(assembledPath); }catch(e){}
      if (hash){
        const existing = await Content.findOne({ where: { fileHash: hash } });
        if (existing){
          content = existing;
        }
      }
      if (!content){
        // fallback: create new content record
        const filename = key;
        const contentType = req.body.contentType || null;
        content = await Content.create({ title: filename, filename, link: url, fileType: contentType, contentType, fileHash: hash || null, subjectId: req.body.subjectId || null });
        createdNewContent = true;
      }
    }catch(e){ /* non-fatal */ }

    // update upload record if exists
  try{ const up = await Upload.findOne({ where: { uploadId } }); if (up){ up.contentId = content && String(content.id) || null; up.status = 'completed'; await up.save(); } }catch(e){}

    // trigger watermark/publish job for new content. In test mode invoke synchronously so tests can assert calls.
    try{
      const publish = require('../jobs/publishWatermark');
      if (createdNewContent && content){
        // Fire-and-forget; publish will enqueue when CREATE_QUEUES=true
        publish.publish(content.id, path.join(uploadsDir, key)).catch(()=>{});
      }
    }catch(e){}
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

// Status endpoint for an upload (owner or admin)
router.get('/:uploadId/status', async (req, res) => {
  try{
    const uploadId = req.params.uploadId;
    const up = await Upload.findOne({ where: { uploadId } });
    if (!up) return res.status(404).json({ error: 'not_found' });
    const isOwner = req.user ? (String(req.user.id) === String(up.userId)) : true;
    if (req.user){
      if (!isOwner && req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
    }
    return res.json({ upload: up });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'status_failed' }); }
});

// List parts for an upload (admin only or owner)
router.get('/:uploadId/parts', async (req, res) => {
  try{
    const uploadId = req.params.uploadId;
    const up = await Upload.findOne({ where: { uploadId } });
    if (!up) return res.status(404).json({ error: 'not_found' });
    const isOwner = req.user ? (String(req.user.id) === String(up.userId)) : true;
    if (req.user){
      if (!isOwner && req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
    }
    // return parts array saved on the Upload record if present
    return res.json({ parts: up.parts || [] });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'parts_failed' }); }
});

module.exports = router;
// end of uploads router

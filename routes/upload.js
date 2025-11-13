const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const auth = require('../middleware/auth');
const { Upload, File } = require('../models');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, uploadsDir); },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname) || '';
    const basename = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9-_\.]/g, '_');
    const out = `${Date.now()}-${Math.round(Math.random()*1e9)}-${basename}${ext}`;
    cb(null, out);
  }
});

const upload = multer({ storage, limits: { fileSize: parseInt(process.env.MAX_UPLOAD_SIZE || '524288000') } });

// POST /upload - require authentication (minimal: save file and record)
router.post('/upload', auth.required, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'no_file' });
    const userId = req.user ? String(req.user.id) : null;

    // Create a simple Upload record. We'll use createdAt as the upload_time.
    const uploadRecord = await Upload.create({
      key: req.file.filename,
      filename: req.file.originalname,
      userId,
      contentType: req.file.mimetype,
      totalSize: req.file.size,
      status: 'completed'
    });

    return res.status(201).json({
      filename: uploadRecord.filename,
      user_id: uploadRecord.userId,
      upload_time: uploadRecord.createdAt
    });
  } catch (e) {
    console.error('upload route error', e && e.message || e);
    return res.status(500).json({ error: 'upload_failed' });
  }
});

module.exports = router;

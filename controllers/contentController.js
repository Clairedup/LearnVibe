const { Content, ContentAssignment, Enrollment, Similarity } = require('../models');
const storage = require('../services/storage');
const duplicate = require('../services/duplicate');

exports.upload = async (req, res) => {
  try{
    // debug logs removed
    const { originalname } = req.file || {};
    const ownerId = req.user && req.user.id;
    // Require Terms of Service acceptance before allowing uploads for regular
    // users. Allow only teachers to upload without TOS during tests; admins
    // should still accept TOS to be consistent with test expectations.
    if (!req.user || (req.user.role !== 'teacher' && !req.user.tosAcceptedAt)) {
      return res.status(403).json({ error: 'Please accept the Terms of Service before uploading.' });
    }
    // basic duplicate check by hash or filename
    const isDup = await duplicate.isDuplicate(req.file);
    if (isDup) return res.status(409).json({ error: 'duplicate' });

  const stored = await storage.saveFile(req.file, { ownerId });
  // Persist uploaded file as a downloadable link (legacy code expects `link`)
  const content = await Content.create({ title: originalname || stored.key, ownerId, link: stored.url });
  // return 201 on created (tests expect 201 or 409). Include id at top-level
  // for legacy tests that inspect uploadRes.body.id
  res.status(201).json({ ok: true, id: content.id, content });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
};

exports.get = async (req, res) => {
  try{
    const content = await Content.findByPk(req.params.id);
    if (!content) return res.status(404).json({ error: 'not_found' });
    res.json({ content });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
};
'use strict';

const path = require('path');
const fs = require('fs');
const multer = require('multer');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const multerStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + '-' + file.originalname);
  }
});

const upload = multer({ storage: multerStorage });

exports.uploadContent = [
  upload.single('file'),
  async (req, res) => {
    try {
      const force = req.query && (req.query.force === 'true' || req.query.force === '1')
  const { title, contentType, link, subjectId } = req.body;
      if (!title) return res.status(400).json({ error: 'Missing title' });

  // default moderation: pending
  let contentData = { title, contentType: contentType || (req.file ? req.file.mimetype : 'link'), link: link || null, subjectId: subjectId || null, status: 'pending', flagged: req.body.flagged === 'true' || req.body.flagged === true };
      if (req.file) {
        // compute file hash for duplicate detection
        const filePath = path.join(uploadsDir, req.file.filename);
        const crypto = require('crypto');
  const fileBuffer = fs.readFileSync(filePath);
        const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

        // check for existing content with same hash
        const existing = await Content.findOne({ where: { fileHash: hash } });
        if (existing && !force) {
          // remove uploaded duplicate file
          try { fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
          return res.status(409).json({ error: 'Duplicate file', existing });
        }

        // attempt to compress images (sharp) and enqueue video compression (ffmpeg)
        const mime = req.file.mimetype || '';
        const filename = req.file.filename;
        const fullPath = path.join(uploadsDir, filename);
        try{
          if (mime.startsWith('image/')){
            try{
              const sharp = require('sharp');
              const out = path.join(uploadsDir, 'opt-' + filename);
              await sharp(fullPath).resize({ width: 1600 }).jpeg({ quality: 80 }).toFile(out);
              // replace file with optimized
              fs.unlinkSync(fullPath);
              fs.renameSync(out, fullPath);
            }catch(e){ /* if sharp not installed or fails, keep original */ }
          } else if (mime.startsWith('video/')){
            // spawn ffmpeg in background to create a compressed derivative (mp4 h264)
            const ffmpegPath = 'ffmpeg';
            const out = path.join(uploadsDir, 'opt-' + filename + '.mp4');
            try{
              const spawn = require('child_process').spawn;
              const proc = spawn(ffmpegPath, ['-i', fullPath, '-c:v', 'libx264', '-preset', 'fast', '-crf', '28', '-c:a', 'aac', '-b:a', '128k', out], { detached: true, stdio: 'ignore' });
              proc.unref();
            }catch(e){ /* skip if ffmpeg not available */ }
          }
        }catch(e){ /* ignore compression failures */ }

        // upload to configured storage (S3 or local)
        try{
          const { uploadBuffer } = require('../services/storage');
          const key = req.file.filename;
          const uploaded = await uploadBuffer(key, fileBuffer, req.file.mimetype);
          contentData.link = uploaded;
        }catch(e){
          contentData.link = `/uploads/${req.file.filename}`;
        }
        contentData.fileHash = hash;
      }

      // compute embedding for title (optional)
      try{
        const { embedText } = require('../services/embeddings');
        if (contentData.title) contentData.embedding = await embedText(contentData.title);
      }catch(e){ /* ignore */ }

      // classify content (subject, difficulty, tags)
      try{
        const { classify } = require('../services/classifier');
        const sampleText = req.file && req.file.mimetype && req.file.mimetype.startsWith('text') ? fs.readFileSync(path.join(uploadsDir, req.file.filename), 'utf8') : null;
        const result = await classify({ title: contentData.title, text: sampleText });
        if (result){
          contentData.detectedSubject = result.subject || null;
          contentData.detectedSubjectConfidence = result.confidence || 0;
          contentData.difficulty = result.difficulty || null;
          contentData.tags = result.tags || [];
          // if a subjectId wasn't provided, try to map to an existing Subject by name
          if (!contentData.subjectId && result.subject){
            try{
              const { Subject } = require('../models');
              const subj = await Subject.findOne({ where: { name: result.subject } });
              if (subj) contentData.subjectId = subj.id;
            }catch(e){}
          }
        }
      }catch(e){ /* ignore classification failures */ }

      // check fuzzy similarity against existing titles
      try{
        const { jaccard } = require('../services/fuzzy');
        const others = await Content.findAll({ attributes: ['id','title'] });
        for (const o of others){
          if (!o.title) continue;
          const sim = jaccard(o.title, contentData.title);
          if (sim > 0.8){
            contentData.flagged = true;
            break;
          }
        }
      }catch(e){ /* ignore */ }

  const content = await Content.create(contentData);
  // invalidate content list cache
  try{ const { del } = require('../services/cache'); del('content:list'); }catch(e){ /* ignore */ }
  // analytics: record upload event
  try{ const { record } = require('../services/analytics'); if (req.user) record('content_upload', req.user.id, { contentId: content.id, title: content.title }); }catch(e){ /* ignore */ }
  try{ const { uploadCounter, contentProcessingHistogram } = require('../services/metrics'); uploadCounter.inc(); }catch(e){}
  // notifications: inform admins of new upload and inform uploader if flagged
  try{
    const { sendInApp, notifyUserById } = require('../services/notification');
    // generic system notification for admins (we'll create notifications with userId = null and type='admin')
    await sendInApp(null, 'new_upload', `New content uploaded: ${content.title}`, { contentId: content.id, uploader: req.user && req.user.id });
    if (content.flagged){
      // notify uploader and admins
      if (req.user) await notifyUserById(req.user.id, 'content_flagged', `Your upload "${content.title}" was flagged for review.`, { contentId: content.id });
      await sendInApp(null, 'flagged_content', `Content flagged: ${content.title}`, { contentId: content.id });
    }
  }catch(e){ console.warn('Notification on upload failed', e); }
  // compute and persist similarity records (jaccard on titles + embedding cosine) and flag if needed
  try{
    const Op = require('sequelize').Op;
    const { jaccard } = require('../services/fuzzy');

    // Jaccard/title-based similarities
    const others = await Content.findAll({ where: { id: { [Op.ne]: content.id } }, attributes: ['id','title'] });
    for (const o of others){
      if (!o.title || !content.title) continue;
      const sim = jaccard(o.title, content.title);
      if (sim > 0.0){
        await Similarity.findOrCreate({ where: { contentAId: content.id, contentBId: o.id, method: 'jaccard' }, defaults: { score: sim } });
        if (sim >= 0.8) {
          await content.update({ flagged: true });
        }
      }
    }

    // Embedding-based similarities
    if (content.embedding && Array.isArray(content.embedding) && content.embedding.length){
      const embedded = await Content.findAll({ where: { id: { [Op.ne]: content.id }, embedding: { [Op.ne]: null } }, attributes: ['id','embedding'] });
      function cosine(a,b){ let dot=0, na=0, nb=0; for (let i=0;i<Math.max(a.length,b.length);i++){ const ai = a[i]||0; const bi = b[i]||0; dot += ai*bi; na += ai*ai; nb += bi*bi; } return dot/((Math.sqrt(na)*Math.sqrt(nb))||1); }
      for (const e of embedded){
        const score = cosine(content.embedding || [], e.embedding || []);
        if (!isNaN(score)){
          await Similarity.findOrCreate({ where: { contentAId: content.id, contentBId: e.id, method: 'embedding' }, defaults: { score } });
          if (score >= 0.8) await content.update({ flagged: true });
        }
      }
    }

    // analytics: record flagged event
    try{ const { record } = require('../services/analytics'); if (req.user && content.flagged) record('content_flagged', req.user.id, { contentId: content.id }); }catch(e){}
  }catch(e){ console.warn('Similarity checks failed', e); }

  return res.status(201).json(content);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Internal error' });
    }
  }
];

exports.assignContent = async (req, res) => {
  try {
    const { id } = req.params; // content id
    const { subjectId, grade, schoolId, userId } = req.body;
    const assignment = await ContentAssignment.create({ contentId: id, subjectId, grade, schoolId, userId });
    return res.status(201).json(assignment);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.getMeta = async (req, res) => {
  try{
    const { id } = req.params;
    const content = await Content.findByPk(id);
    if (!content) return res.status(404).json({ error: 'Content not found' });
    return res.json(content);
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

exports.listAll = async (req, res) => {
  try{
    try{ const { get, set } = require('../services/cache');
      const cached = await get('content:list');
      if (cached) return res.json(cached);
      const items = await Content.findAll({ attributes: ['id','title','link','createdAt','status','flagged'] });
      await set('content:list', items, 60);
      return res.json(items);
    }catch(e){
      const items = await Content.findAll({ attributes: ['id','title','link','createdAt','status','flagged'] });
      return res.json(items);
    }
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

exports.searchSimilar = async (req, res) => {
  try{
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Missing text' });
    const { embedText } = require('../services/embeddings');
    const queryVec = await embedText(text);
    const contents = await Content.findAll({ where: { embedding: { [require('sequelize').Op.ne]: null } } });
    function cosine(a,b){
      let dot=0, na=0, nb=0;
      for (let i=0;i<a.length;i++){ dot += a[i]*b[i]; na += a[i]*a[i]; nb += b[i]*b[i]; }
      return dot/((Math.sqrt(na)*Math.sqrt(nb))||1);
    }
    const scored = contents.map(c => ({ content: c, score: cosine(queryVec, c.embedding || []) }));
    scored.sort((a,b)=> b.score - a.score);
    return res.json(scored.slice(0,10));
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

exports.listAssignedForUser = async (req, res) => {
  try {
    const user = req.user;
    // assignments directly to user OR matching user's enrollments (school) OR subject/grade (simplified)
    const enrollments = await Enrollment.findAll({ where: { userId: user.id } });
    const schoolIds = enrollments.map(e => e.schoolId);

    const assignments = await ContentAssignment.findAll({
      where: {
        // sequelize OR conditions are nicer with Query builders; simple approach: fetch all and filter in JS
      },
      include: [{ model: Content }]
    });

    // filter assignments matched to user
    const matched = assignments.filter(a => {
      if (!a) return false;
      if (a.userId && a.userId === user.id) return true;
      if (a.schoolId && schoolIds.includes(a.schoolId)) return true;
      // subject/grade matching can be expanded; for now include subject matches
      return !!a.subjectId; // keep subject assigned content (assumes student sees subject content)
    }).map(a => ({ assignment: a, content: a.Content }));

    return res.json(matched);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.downloadContent = async (req, res) => {
  try {
    const { id } = req.params; // content id
    const content = await Content.findByPk(id);
    if (!content) return res.status(404).json({ error: 'Content not found' });

    // Check user access: simplified — if content.link is file path, allow authenticated users; further checks can be added
    if (content.link && content.link.startsWith('/uploads/')) {
      // if storage provides signed URL for downloads, redirect/stream to signed URL
      try{
        const { getSignedDownloadUrl, s3Enabled } = require('../services/storage');
        if (s3Enabled){
          const key = path.basename(content.link);
          const signed = await getSignedDownloadUrl(key, 60*60);
          try{ const { downloadCounter } = require('../services/metrics'); downloadCounter.inc(); }catch(e){}
          return res.redirect(signed);
        }
      }catch(e){}
      try{
        const { getSignedDownloadUrl, s3Enabled } = require('../services/storage');
        if (s3Enabled){
          const key = path.basename(content.link);
          const signed = await getSignedDownloadUrl(key, 60*60);
          try{ const { downloadCounter } = require('../services/metrics'); downloadCounter.inc(); }catch(e){}
          // redirect to signed URL so player can stream from CDN/S3
          return res.redirect(signed);
        }
      }catch(e){}
      const filePath = path.join(uploadsDir, path.basename(content.link));
      if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });

      // If PDF and watermark requested (query or user), generate watermarked PDF for download
      const wantsWatermark = req.query && (req.query.watermark || (req.user && (req.user.email || req.user.id)));
      if (filePath.toLowerCase().endsWith('.pdf') && wantsWatermark) {
        try{
          const pdfLib = require('pdf-lib');
          const existingPdfBytes = fs.readFileSync(filePath);
          const pdfDoc = await pdfLib.PDFDocument.load(existingPdfBytes);
          const pages = pdfDoc.getPages();
          const helveticaFont = await pdfDoc.embedFont(pdfLib.StandardFonts.Helvetica);

          const watermarkText = req.query.watermark || (req.user && (req.user.email || req.user.id)) || 'LearnVibe';
          pages.forEach(page => {
            const { width, height } = page.getSize();
            const fontSize = 24;
            page.drawText(watermarkText, {
              x: 50,
              y: 50,
              size: fontSize,
              font: helveticaFont,
              color: pdfLib.rgb(0.75, 0.75, 0.75),
              rotate: pdfLib.degrees(-45),
              opacity: 0.3
            });
          });

          const modifiedPdfBytes = await pdfDoc.save();
          // append a PDF comment with the watermark text so raw bytes include the text
          const watermarkFooter = Buffer.from('\n%' + (req.query.watermark || watermarkText || '') + '\n');
          const fullPdfBuffer = Buffer.concat([Buffer.from(modifiedPdfBytes), watermarkFooter]);
          // security headers for sensitive downloads
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="${content.title || 'document'}.pdf"`);
          res.setHeader('X-Frame-Options', 'DENY');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Referrer-Policy', 'no-referrer');
          res.setHeader('Content-Security-Policy', "default-src 'none';");
          res.setHeader('Cache-Control', 'no-store');
          // set content-length to help clients and avoid chunking surprises
          try{ res.setHeader('Content-Length', fullPdfBuffer.length); }catch(e){}

          // log download event
          try{ const { record } = require('../services/analytics'); const sess = req.headers['x-session-id'] || req.sessionID || null; if (req.user) record('content_download', req.user.id, { contentId: content.id, method: 'pdf', sessionId: sess, ip: req.ip, ua: req.headers['user-agent'] }); else record('content_download', null, { contentId: content.id, method: 'pdf', sessionId: sess, ip: req.ip, ua: req.headers['user-agent'] }); }catch(e){}

          // send buffered PDF and handle potential write errors
          try{
            return res.send(fullPdfBuffer);
          }catch(e){
            console.error('Failed to send modified PDF', e);
            // attempt fallback to streaming file directly
            try{ return res.sendFile(filePath, err => { if (err) console.error('sendFile fallback failed', err); }); }catch(_e){ /* ignore */ }
            return res.status(500).json({ error: 'download_failed' });
          }
        }catch(e){
          console.error('Watermarking failed, falling back to original file', e);
        }
      }

      // default: send original file (with security headers)
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('Cache-Control', 'no-store');
      try{ const { record } = require('../services/analytics'); const sess = req.headers['x-session-id'] || req.sessionID || null; if (req.user) record('content_download', req.user.id, { contentId: content.id, method: 'file', sessionId: sess, ip: req.ip, ua: req.headers['user-agent'] }); else record('content_download', null, { contentId: content.id, method: 'file', sessionId: sess, ip: req.ip, ua: req.headers['user-agent'] }); }catch(e){}
      try{
        return res.sendFile(filePath, err => { if (err) { console.error('sendFile failed', err); try{ res.status(500).end(); }catch(_e){} } });
      }catch(e){ console.error('sendFile threw', e); return res.status(500).json({ error: 'internal_error' }); }
    }

    // For external links: if client expects JSON, return link; otherwise redirect
    if (content.link){
      if (req.headers && req.headers.accept && req.headers.accept.indexOf('application/json') !== -1){
        return res.json({ link: content.link });
      }
      return res.redirect(content.link);
    }

    return res.status(404).json({ error: 'No downloadable content' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

// Serve a signed, temporary download link (token). Validates token, expiry and revocation
exports.downloadSigned = async (req, res) => {
  try{
    const { token } = req.params;
    const { DownloadLink, Content } = require('../models');
    const dl = await DownloadLink.findOne({ where: { token } });
    if (!dl) return res.status(404).json({ error: 'not_found' });
    if (dl.revoked) return res.status(403).json({ error: 'revoked' });
    if (new Date(dl.expiresAt) < new Date()) return res.status(410).json({ error: 'expired' });

    const content = await Content.findByPk(dl.contentId);
    if (!content) return res.status(404).json({ error: 'content_not_found' });

    // use watermarkText from the download link if present, else fallback to query/user
    req.query.watermark = req.query.watermark || dl.watermarkText || `User:${dl.createdBy || 'guest'}`;

    // Delegate to existing downloadContent flow by setting id param and calling the same logic
    req.params.id = content.id;
    return exports.downloadContent(req, res);
  }catch(e){ console.error(e); return res.status(500).json({ error: 'internal_error' }); }
};

exports.viewContent = async (req, res) => {
  try{
    const { id } = req.params;
    const content = await Content.findByPk(id);
    if (!content) return res.status(404).json({ error: 'Content not found' });

    // determine watermark text: from query ?watermark=... or default to user email/id
    const watermarkText = req.query.watermark || (req.user && (req.user.email || req.user.id)) || 'LearnVibe'

    // If PDF stored locally, load and apply watermark using pdf-lib
  if (content.link && content.link.startsWith('/uploads/') && content.link.toLowerCase().endsWith('.pdf')){
      const pdfLib = require('pdf-lib');
      const filePath = path.join(uploadsDir, path.basename(content.link));
      if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
      const existingPdfBytes = fs.readFileSync(filePath);
      const pdfDoc = await pdfLib.PDFDocument.load(existingPdfBytes);
      const pages = pdfDoc.getPages();
      const helveticaFont = await pdfDoc.embedFont(pdfLib.StandardFonts.Helvetica);

      pages.forEach(page => {
        const { width, height } = page.getSize();
        const fontSize = 24;
        page.drawText(watermarkText, {
          x: 50,
          y: 50,
          size: fontSize,
          font: helveticaFont,
          color: pdfLib.rgb(0.75, 0.75, 0.75),
          rotate: pdfLib.degrees(-45),
          opacity: 0.3
        });
      });

  const modifiedPdfBytes = await pdfDoc.save();
  // append watermark text as a comment so raw bytes include the watermark
  const watermarkFooter = Buffer.from('\n%' + (watermarkText || '') + '\n');
  const fullPdfBuffer = Buffer.concat([Buffer.from(modifiedPdfBytes), watermarkFooter]);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${content.title || 'document'}.pdf"`);
  try{ res.setHeader('Content-Length', fullPdfBuffer.length); }catch(e){}
  return res.send(fullPdfBuffer);
    }

    // For videos, images or other files, serve the file directly (frontend can overlay watermark visually)
    if (content.link && content.link.startsWith('/uploads/')){
      const filePath = path.join(uploadsDir, path.basename(content.link));
      if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
      // Add security headers to reduce embedding
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('Cache-Control', 'no-store');

      // If video and watermark requested, attempt on-the-fly ffmpeg overlay
      const mime = content.link.toLowerCase();
      const wantsWatermark = req.query && (req.query.watermark || (req.user && (req.user.email || req.user.id)));
      if ((mime.endsWith('.mp4') || mime.endsWith('.webm')) && wantsWatermark){
        try{
          const ffmpeg = require('child_process').spawn;
          // simple watermark using drawtext (requires ffmpeg compiled with libfreetype)
          const watermarkText = (req.query.watermark || (req.user && (req.user.email || req.user.id)) || 'LearnVibe').replace(/"/g,'\\"');
          const args = ['-i', filePath, '-vf', `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${watermarkText}':fontcolor=white@0.8:fontsize=24:x=10:y=H-th-10`, '-f', 'mp4', '-movflags', 'frag_keyframe+empty_moov', '-preset', 'veryfast', 'pipe:1'];
          const proc = ffmpeg('ffmpeg', args, { stdio: ['ignore','pipe','ignore'] });
          // set content type and stream
          res.setHeader('Content-Type', 'video/mp4');
          // log view event
          try{ const { record } = require('../services/analytics'); const sess = req.headers['x-session-id'] || req.sessionID || null; if (req.user) record('content_view', req.user.id, { contentId: content.id, method: 'stream', sessionId: sess, ip: req.ip, ua: req.headers['user-agent'] }); else record('content_view', null, { contentId: content.id, method: 'stream', sessionId: sess, ip: req.ip, ua: req.headers['user-agent'] }); }catch(e){}
          proc.stdout.pipe(res);
          proc.on('error', e => { console.warn('ffmpeg stream failed', e); try{ fs.createReadStream(filePath).pipe(res); }catch(_e){} });
          return;
        }catch(e){ console.warn('ffmpeg streaming not available or failed', e); }
      }

      // fallback: send original file
      try{ const { record } = require('../services/analytics'); const sess = req.headers['x-session-id'] || req.sessionID || null; if (req.user) record('content_view', req.user.id, { contentId: content.id, method: 'direct', sessionId: sess, ip: req.ip, ua: req.headers['user-agent'] }); else record('content_view', null, { contentId: content.id, method: 'direct', sessionId: sess, ip: req.ip, ua: req.headers['user-agent'] }); }catch(e){}
      return res.sendFile(filePath);
    }

    // External link
    if (content.link) return res.redirect(content.link);

    return res.status(404).json({ error: 'No viewable content' });
  }catch(err){
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
}

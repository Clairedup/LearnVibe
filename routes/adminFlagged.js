const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { FlaggedUpload, File, UploadLog, User } = require('../models');
const path = require('path');
const fs = require('fs');

// GET /admin/flagged - protected for admin only
router.get('/admin/flagged', auth.required, async (req, res) => {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  const flagged = await FlaggedUpload.findAll({ where: { reviewed: false }, order: [['created_at','DESC']] });
  const rows = [];
  for (const f of flagged){
    const file = await File.findByPk(f.file_id);
    const uploader = f.user_id ? await User.findByPk(f.user_id) : null;
    rows.push({ id: f.id, filename: file ? file.original_name : '(missing)', uploader: uploader ? uploader.getEmail() : null, similarity_score: f.similarity_score, upload_time: f.created_at, file_id: f.file_id });
  }
  // simple HTML table
  let html = '<h2>Flagged Uploads</h2><table border="1"><tr><th>Filename</th><th>Uploader</th><th>Score</th><th>Uploaded</th><th>Actions</th></tr>';
  for (const r of rows){
    html += `<tr><td>${r.filename}</td><td>${r.uploader||''}</td><td>${r.similarity_score}</td><td>${r.upload_time}</td><td><form method="post" action="/admin/flagged/approve"><input type="hidden" name="id" value="${r.id}"/><button type="submit">Approve</button></form><form method="post" action="/admin/flagged/reject" style="margin-top:4px"><input type="hidden" name="id" value="${r.id}"/><button type="submit">Reject</button></form></td></tr>`;
  }
  html += '</table>';
  res.send(html);
});

// Approve
router.post('/admin/flagged/approve', auth.required, async (req, res) => {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  const id = req.body.id;
  const flagged = await FlaggedUpload.findByPk(id);
  if (!flagged) return res.status(404).json({ error: 'Not found' });
  flagged.reviewed = true; flagged.removed = false; await flagged.save();
  try{ await UploadLog.create({ file_id: flagged.file_id, user_id: flagged.user_id, action: 'approved', details: { flaggedId: id } }); }catch(e){}
  res.redirect('/admin/flagged');
});

// Reject
router.post('/admin/flagged/reject', auth.required, async (req, res) => {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  const id = req.body.id;
  const flagged = await FlaggedUpload.findByPk(id);
  if (!flagged) return res.status(404).json({ error: 'Not found' });
  // delete file from storage
  const file = await File.findByPk(flagged.file_id);
  if (file){
    try{ fs.unlinkSync(path.join(__dirname, '..', file.file_path.replace(/^\//, ''))); }catch(e){}
    try{ await UploadLog.create({ file_id: file.id, user_id: file.user_id, action: 'rejected_delete', details: { flaggedId: id } }); }catch(e){}
  }
  flagged.removed = true; flagged.reviewed = true; await flagged.save();
  res.redirect('/admin/flagged');
});

module.exports = router;

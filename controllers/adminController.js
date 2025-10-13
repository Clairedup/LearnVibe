const { Content, Audit } = require('../models');

exports.approveContent = async (req, res) => {
  try{
    const { id } = req.params;
    const content = await Content.findByPk(id);
    if (!content) return res.status(404).json({ error: 'not_found' });
    content.status = 'approved';
    await content.save();
    await Audit.create({ action: 'approve', objectType: 'Content', objectId: id, actorId: req.user && req.user.id });
    return res.json({ ok: true, content });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
};

// Manage temporary signed download links
exports.createDownloadLink = async (req, res) => {
  try{
    const { contentId, watermarkText, hours = 24 } = req.body;
    if (!contentId) return res.status(400).json({ error: 'missing_contentId' });
    const token = require('crypto').randomBytes(24).toString('hex');
    const { DownloadLink } = require('../models');
    const expiresAt = new Date(Date.now() + (parseInt(hours,10) || 24) * 3600 * 1000);
    const dl = await DownloadLink.create({ token, contentId, watermarkText: watermarkText || null, createdBy: req.user && req.user.id, expiresAt });
    return res.status(201).json({ ok: true, link: `/api/v1/content/download-signed/${token}`, download: dl });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'internal_error' }); }
};

exports.listDownloadLinks = async (req, res) => {
  try{
    const { DownloadLink } = require('../models');
    const items = await DownloadLink.findAll({ order: [['createdAt','DESC']], include: [{ model: require('../models').Content, as: 'content' }] });
    return res.json(items);
  }catch(e){ console.error(e); return res.status(500).json({ error: 'internal_error' }); }
};

exports.revokeDownloadLink = async (req, res) => {
  try{
    const { id } = req.params;
    const { DownloadLink } = require('../models');
    // debug logs removed
    const dl = await DownloadLink.findByPk(id);
    // debug logs removed
    if (!dl) return res.status(404).json({ error: 'not_found' });
    dl.revoked = true; await dl.save();
    return res.json({ ok: true });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'internal_error' }); }
};

// Run video watermark worker on-demand
exports.runVideoWorker = async (req, res) => {
  try{
    const worker = require('../workers/videoWatermarkWorker');
  const processed = await worker.runOnce({ dryRun: process.env.SKIP_FFMPEG === '1' });
    // append admin log entries
    try{ const { appendLog } = require('./adminControllerHelpers') }catch(e){}
    // write to actions log via appendLog function if available
    try{
      const helpers = require('../controllers/adminController');
      // adminController has appendLog in module scope; call via exported helper pattern not available, so write log directly here
      const fs = require('fs');
      const path = require('path');
      const logsPath = path.join(__dirname, '..', 'logs');
      const actionsLog = path.join(logsPath, 'actions.log');
      if (!fs.existsSync(logsPath)) fs.mkdirSync(logsPath, { recursive: true });
      for (const p of processed){
        const line = `[${new Date().toISOString()}] ADMIN ${req.user && req.user.id} PREGENERATED VIDEO ${p.id} -> ${p.outPath || p.generatedPath || ''}\n`;
        try{ fs.appendFileSync(actionsLog, line); } catch(e){}
      }
    }catch(e){ /* ignore logging failures */ }

    return res.json({ ok: true, processed });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'internal_error' }); }
};

exports.rejectContent = async (req, res) => {
  try{
    const { id } = req.params;
    const { reason } = req.body;
    const content = await Content.findByPk(id);
    if (!content) return res.status(404).json({ error: 'not_found' });
    content.status = 'rejected';
    content.flagged = true;
    await content.save();
    await Audit.create({ action: 'reject', objectType: 'Content', objectId: id, actorId: req.user && req.user.id, metadata: { reason } });
    return res.json({ ok: true, content });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
};
 'use strict';

const { User, School, Subject, TeacherSubject } = require('../models');
const fs = require('fs');
const path = require('path');
const logsPath = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logsPath)) fs.mkdirSync(logsPath, { recursive: true });
const actionsLog = path.join(logsPath, 'actions.log');

function appendLog(entry){
  const line = `[${new Date().toISOString()}] ${entry}\n`;
  try{ fs.appendFileSync(actionsLog, line); } catch(e){ console.error('Failed to write log', e) }
}

// Simple content search for admin autocomplete
exports.searchContent = async (req, res) => {
  try{
    const q = (req.query.q || '').trim();
    if (!q) return res.json([]);
    const { Content } = require('../models');
    const { Op, fn, col, where: seqWhere, literal } = require('sequelize');
    let rows;
    try{
      // Prefer case-insensitive iLike when dialect supports it (Postgres). For
      // SQLite, fallback to lower(title) LIKE lower(query).
      rows = await Content.findAll({ where: { title: { [Op.iLike]: `%${q}%` } }, limit: 10, order: [['createdAt','DESC']] });
    }catch(e){
      // likely sqlite which doesn't support ILIKE
      const pattern = `%${q.toLowerCase()}%`;
      rows = await Content.findAll({ where: seqWhere(fn('lower', col('title')), { [Op.like]: pattern }), limit: 10, order: [['createdAt','DESC']] });
    }
    return res.json(rows.map(r=>({ id: r.id, title: r.title })));
  }catch(e){ console.error(e); return res.status(500).json({ error: 'internal_error' }); }
};

exports.overview = async (req, res) => {
  try {
    const [userCount, schoolCount, subjectCount, contentCount] = await Promise.all([
      User.count(),
      School.count(),
      Subject.count(),
      Content.count()
    ]);

    const recentUsers = await User.findAll({ limit: 10, order: [['createdAt','DESC']] });
    const recentSchools = await School.findAll({ limit: 10, order: [['createdAt','DESC']] });

    return res.json({ userCount, schoolCount, subjectCount, contentCount, recentUsers, recentSchools });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.verifySchool = async (req, res) => {
  try {
    const { id } = req.params;
    const school = await School.findByPk(id);
    if (!school) return res.status(404).json({ error: 'School not found' });
    school.verified = true;
    await school.save();
    return res.json({ message: 'School verified' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.approveUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.verified = true;
    await user.save();
    return res.json({ message: 'User approved' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.assignTeacherToSubject = async (req, res) => {
  try {
    const { teacherId, subjectId, schoolId } = req.body;
    const teacher = await User.findByPk(teacherId);
    if (!teacher || teacher.role !== 'teacher') return res.status(400).json({ error: 'Invalid teacher' });

    const ts = await TeacherSubject.create({ teacherId, subjectId, schoolId });
    return res.status(201).json(ts);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.unverifiedUsers = async (req, res) => {
  try {
    const users = await User.findAll({ where: { verified: false } });
    return res.json(users);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.unverifiedSchools = async (req, res) => {
  try {
    const schools = await School.findAll({ where: { verified: false } });
    return res.json(schools);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.flaggedContent = async (req, res) => {
  try{
    const items = await Content.findAll({ where: { flagged: true } });
    return res.json(items);
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

exports.pendingContent = async (req, res) => {
  try{
    const items = await Content.findAll({ where: { status: 'pending' } });
    return res.json(items);
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

exports.approveContent = async (req, res) => {
  try{
    const { id } = req.params;
    const content = await Content.findByPk(id);
    if (!content) return res.status(404).json({ error: 'Content not found' });
    content.status = 'approved';
    content.flagged = false;
    await content.save();
    appendLog(`ADMIN ${req.user && req.user.id} APPROVED CONTENT ${id}`);
    try{ const { notifyUserById } = require('../services/notification'); if (content && content.userId) await notifyUserById(content.userId, 'content_approved', `Your content "${content.title}" has been approved.`, { contentId: content.id }); }catch(e){}
    return res.json({ message: 'Content approved', content });
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

exports.rejectContent = async (req, res) => {
  try{
    const { id } = req.params;
    const content = await Content.findByPk(id);
    if (!content) return res.status(404).json({ error: 'Content not found' });
    content.status = 'rejected';
    await content.save();
    appendLog(`ADMIN ${req.user && req.user.id} REJECTED CONTENT ${id}`);
    try{ const { notifyUserById } = require('../services/notification'); if (content && content.userId) await notifyUserById(content.userId, 'content_rejected', `Your content "${content.title}" has been rejected.`, { contentId: content.id }); }catch(e){}
    return res.json({ message: 'Content rejected', content });
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

exports.actionLogs = async (req, res) => {
  try{
    const txt = fs.existsSync(actionsLog) ? fs.readFileSync(actionsLog, 'utf8') : '';
    return res.json({ logs: txt });
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

exports.reports = async (req, res) => {
  try{
    const { sequelize } = require('../models');
    // daily uploads (last 14 days)
    const uploads = await sequelize.query(
      `SELECT DATE("createdAt") as day, COUNT(*) as uploads FROM "Contents" WHERE "createdAt" > NOW() - INTERVAL '14 days' GROUP BY DATE("createdAt") ORDER BY day ASC;`,
      { type: sequelize.QueryTypes.SELECT }
    );

    // daily new users (last 14 days)
    const newUsers = await sequelize.query(
      `SELECT DATE("createdAt") as day, COUNT(*) as users FROM "Users" WHERE "createdAt" > NOW() - INTERVAL '14 days' GROUP BY DATE("createdAt") ORDER BY day ASC;`,
      { type: sequelize.QueryTypes.SELECT }
    );

    // revenue summary (payments table) - last 30 days
    const revenue = await sequelize.query(
      `SELECT DATE("createdAt") as day, SUM("amount") as revenue FROM "Payments" WHERE "status" = 'succeeded' AND "createdAt" > NOW() - INTERVAL '30 days' GROUP BY DATE("createdAt") ORDER BY day ASC;`,
      { type: sequelize.QueryTypes.SELECT }
    );

    return res.json({ uploads, newUsers, revenue });
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

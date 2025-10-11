'use strict';

const { User, School, Subject, Content, TeacherSubject } = require('../models');
const fs = require('fs');
const path = require('path');
const logsPath = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logsPath)) fs.mkdirSync(logsPath, { recursive: true });
const actionsLog = path.join(logsPath, 'actions.log');

function appendLog(entry){
  const line = `[${new Date().toISOString()}] ${entry}\n`;
  try{ fs.appendFileSync(actionsLog, line); } catch(e){ console.error('Failed to write log', e) }
}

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

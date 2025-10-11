'use strict';

const { Subject, User, EnrollmentSubject, Progress } = require('../models');

exports.assignSubjectToUser = async (req, res) => {
  try {
    const { userId, subjectId } = req.body;
    const actor = req.user;
    // allow admin, teacher or the user themselves
    if (actor.role !== 'admin' && actor.role !== 'teacher' && actor.id !== userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // create EnrollmentSubject like link, but user may not belong to a school — allow direct mapping
    const es = await EnrollmentSubject.create({ userId, subjectId, enrollmentId: null });
    return res.status(201).json(es);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.listMySubjects = async (req, res) => {
  try {
    const userId = req.user.id;
    const subjects = await Subject.findAll({
      include: [{ model: EnrollmentSubject, where: { userId }, required: false }]
    });
    return res.json(subjects);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.upsertProgress = async (req, res) => {
  try {
    const { userId, subjectId, contentId, status, percent } = req.body;
    const uid = userId || req.user.id;
    let progress = await Progress.findOne({ where: { userId: uid, subjectId, contentId } });
    if (!progress) {
      progress = await Progress.create({ userId: uid, subjectId, contentId, status, percent });
    } else {
      progress.status = status || progress.status;
      progress.percent = percent != null ? percent : progress.percent;
      await progress.save();
    }
    return res.json(progress);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.listMyProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const records = await Progress.findAll({ where: { userId } });
    return res.json(records);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

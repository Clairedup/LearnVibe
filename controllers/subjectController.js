'use strict';

const { Subject, TeacherSubject, User } = require('../models');

exports.createSubject = async (req, res) => {
  try {
    const { name, grade, category, type } = req.body;
    if (!name) return res.status(400).json({ error: 'Missing name' });
    const subject = await Subject.create({ name, grade, type, category });
    return res.status(201).json(subject);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.assignTeacher = async (req, res) => {
  try {
    const { id } = req.params; // subject id
    const { teacherId, schoolId } = req.body;
    if (!teacherId) return res.status(400).json({ error: 'Missing teacherId' });

    const teacher = await User.findByPk(teacherId);
    if (!teacher || teacher.role !== 'teacher') return res.status(400).json({ error: 'Invalid teacher' });

    const ts = await TeacherSubject.create({ teacherId, subjectId: id, schoolId });
    return res.status(201).json(ts);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.listSubjects = async (req, res) => {
  try {
    try{ const { get, set } = require('../services/cache');
      const cached = await get('subjects:list');
      if (cached) return res.json(cached);
      const subjects = await Subject.findAll({ include: [{ model: TeacherSubject, as: 'teacherSubjects' }] });
      await set('subjects:list', subjects, 300);
      return res.json(subjects);
    }catch(e){
      const subjects = await Subject.findAll({ include: [{ model: TeacherSubject, as: 'teacherSubjects' }] });
      return res.json(subjects);
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

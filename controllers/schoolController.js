'use strict';

const { School, Enrollment, User } = require('../models');

exports.createSchool = async (req, res) => {
  try {
    const { name, province, allowedSubjects } = req.body;
    if (!name) return res.status(400).json({ error: 'Missing name' });
    const school = await School.create({ name, province, allowedSubjects });
    return res.status(201).json(school);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

// Update school: admin can update any; teacher only if they are enrolled in that school
exports.updateSchool = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, province, allowedSubjects } = req.body;
    const school = await School.findByPk(id);
    if (!school) return res.status(404).json({ error: 'School not found' });

    const user = req.user;
    if (user.role === 'teacher') {
      // ensure teacher is enrolled in this school
      const enrollment = await Enrollment.findOne({ where: { userId: user.id, schoolId: id } });
      if (!enrollment) return res.status(403).json({ error: 'Forbidden' });
    } else if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    school.name = name || school.name;
    school.province = province || school.province;
    if (allowedSubjects) school.allowedSubjects = allowedSubjects;
    await school.save();
    return res.json(school);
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

exports.enrollUser = async (req, res) => {
  try {
    const { id } = req.params; // school id
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'Missing userId' });

    const userToEnroll = await User.findByPk(userId);
    if (!userToEnroll) return res.status(404).json({ error: 'User not found' });

    const enrollment = await Enrollment.create({ userId, schoolId: id });
    return res.status(201).json(enrollment);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.listSchools = async (req, res) => {
  try {
    const schools = await School.findAll();
    return res.json(schools);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

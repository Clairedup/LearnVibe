'use strict';

const express = require('express');
const router = express.Router();
const subjectController = require('../controllers/subjectController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Admin creates subjects
router.post('/', authorize('admin'), subjectController.createSubject);

// Admin assigns teacher to subject
router.post('/:id/assign', authorize('admin'), subjectController.assignTeacher);

// list subjects (any authenticated user)
router.get('/', subjectController.listSubjects);

module.exports = router;

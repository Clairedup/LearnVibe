'use strict';

const express = require('express');
const router = express.Router();
const homeschoolController = require('../controllers/homeschoolController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

// Assign a subject to a user (admin/teacher or the user themself)
router.post('/assign-subject', homeschoolController.assignSubjectToUser);

// List subjects assigned to the authenticated user
router.get('/my-subjects', homeschoolController.listMySubjects);

// Progress endpoints
router.post('/progress', homeschoolController.upsertProgress);
router.get('/progress/my', homeschoolController.listMyProgress);

module.exports = router;

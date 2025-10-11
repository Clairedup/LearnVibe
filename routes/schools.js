'use strict';

const express = require('express');
const router = express.Router();
const schoolController = require('../controllers/schoolController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Admins can create schools
router.post('/', authorize('admin'), schoolController.createSchool);

// Admins or allowed teachers can edit
router.put('/:id', schoolController.updateSchool);

// Admin verify school
router.post('/:id/verify', authorize('admin'), schoolController.verifySchool);

// Admin can enroll/link user to a school
router.post('/:id/enroll', authorize('admin'), schoolController.enrollUser);

// list schools (any authenticated user)
router.get('/', schoolController.listSchools);

module.exports = router;

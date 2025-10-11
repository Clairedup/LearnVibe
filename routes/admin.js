'use strict';

const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.use(authorize('admin'));

// Overview dashboard
router.get('/overview', adminController.overview);

// Quick actions
router.post('/verify-school/:id', adminController.verifySchool);
router.post('/approve-user/:id', adminController.approveUser);
router.post('/assign-teacher', adminController.assignTeacherToSubject);

// lists for admin
router.get('/unverified-users', adminController.unverifiedUsers);
router.get('/unverified-schools', adminController.unverifiedSchools);

// Moderation endpoints
router.get('/flagged-content', adminController.flaggedContent);
router.get('/pending-content', adminController.pendingContent);
router.post('/approve-content/:id', adminController.approveContent);
router.post('/reject-content/:id', adminController.rejectContent);
router.get('/logs', adminController.actionLogs);
router.get('/reports', adminController.reports);

module.exports = router;

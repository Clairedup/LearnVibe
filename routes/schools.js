const express = require('express');
const router = express.Router();
const schoolController = require('../controllers/schoolController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

router.use(auth.authenticate);

// Admins can create schools
router.post('/', roles.requireRole('admin'), schoolController.createSchool);

// Update school (admin or teacher enrolled)
router.put('/:id', roles.allowRoles(['admin','tutor']), schoolController.updateSchool);

// Admin verify school
router.post('/:id/verify', roles.requireRole('admin'), schoolController.verifySchool);

// Admin can enroll/link user to a school
router.post('/:id/enroll', roles.requireRole('admin'), schoolController.enrollUser);

// list schools (any authenticated user)
router.get('/', roles.allowRoles(['admin','tutor','learner']), schoolController.listSchools);

module.exports = router;

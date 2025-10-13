const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/rolesController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

router.use(auth.authenticate);

// User requests role upgrade (dev flow)
router.post('/request', ctrl.requestRole);

// Admin assigns role to user
router.post('/assign', roles.requireRole('admin'), ctrl.assignRole);

module.exports = router;

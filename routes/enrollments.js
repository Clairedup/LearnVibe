const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/enrollmentsController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

router.use(auth.authenticate);

router.post('/', roles.requireRole('admin'), ctrl.create);
router.get('/', roles.allowRoles(['admin','tutor']), ctrl.list);
router.delete('/:id', roles.requireRole('admin'), ctrl.delete);

module.exports = router;

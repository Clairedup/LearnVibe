const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validation = require('../middleware/validation');
const ctrl = require('../controllers/learnersController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, authorize(['admin','teacher']), ctrl.index);
router.get('/:id', authenticate, authorize(['admin','teacher']), ctrl.show);
router.post('/', authenticate, authorize('admin'), [ body('email').isEmail().withMessage('invalid_email'), body('password').isLength({ min: 6 }).withMessage('password_too_short') ], validation, ctrl.create);
router.put('/:id', authenticate, authorize('admin'), [ body('name').optional().isString() ], validation, ctrl.update);
router.delete('/:id', authenticate, authorize('admin'), ctrl.del);

module.exports = router;

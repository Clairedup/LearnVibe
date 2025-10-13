const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validation = require('../middleware/validation');
const ctrl = require('../controllers/paymentsController');
const { authenticate, authorize } = require('../middleware/auth');

// Payment intent stub (authenticated)
router.post('/create-intent', authenticate, authorize(['admin','teacher','student']), [ body('amount').optional().isInt({ min: 1 }).withMessage('invalid_amount') ], validation, ctrl.createIntent);
// Webhook placeholder (no auth)
router.post('/webhook', ctrl.webhook);

module.exports = router;

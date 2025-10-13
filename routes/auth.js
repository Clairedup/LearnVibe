const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validation = require('../middleware/validation');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

router.post('/register', [ body('email').isEmail(), body('password').isLength({ min: 6 }) ], validation, authController.register);
// legacy/tests compatibility: accept /signup as an alias for register
router.post('/signup', [ body('email').isEmail(), body('password').isLength({ min: 6 }) ], validation, authController.register);
router.post('/login', [ body('email').isEmail(), body('password').isLength({ min: 6 }) ], validation, authController.login);
router.post('/request-reset', authController.requestPasswordReset);
router.post('/reset', authController.resetPassword);
router.get('/verify', authController.verifyEmail);
router.get('/me', authenticate, authController.me);
router.post('/logout', authenticate, (req, res) => { return res.json({ ok: true }); });

module.exports = router;

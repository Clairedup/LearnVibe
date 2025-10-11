'use strict';

const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');

// create intent requires auth
router.post('/create-intent', authenticate, paymentController.createPaymentIntent);
// webhook should not require auth and should verify signatures in controller
router.post('/webhook', paymentController.webhook);

// Admin-only payouts
router.post('/payouts', authenticate, paymentController.createPayout);

module.exports = router;

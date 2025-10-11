"use strict";

const express = require('express');
const router = express.Router();
const supportController = require('../controllers/supportController');
const { authenticate, authorize } = require('../middleware/auth');

// public create ticket (optionally authenticated)
router.post('/', supportController.create);

// admin endpoints
router.get('/', authenticate, authorize('admin'), supportController.list);
router.post('/:id', authenticate, authorize('admin'), supportController.update);

module.exports = router;

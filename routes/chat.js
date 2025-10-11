const express = require('express');
const router = express.Router();
const chatCtrl = require('../controllers/chatController');
const auth = require('../middleware/auth');

// allow authenticated and anonymous users (auth middleware attaches req.user if token provided)
router.post('/message', auth.optional, chatCtrl.postMessage);

module.exports = router;

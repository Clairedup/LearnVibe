const express = require('express');
const router = express.Router();
const notif = require('../controllers/notificationController');
const auth = require('../middleware/auth');

router.get('/', auth.required, notif.listForUser);
router.post('/:id/read', auth.required, notif.markRead);

module.exports = router;

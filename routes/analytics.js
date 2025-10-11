"use strict";

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { record } = require('../services/analytics');

router.post('/', authenticate, async (req, res) => {
  try{
    const { eventType, metadata } = req.body;
    await record(eventType, req.user && req.user.id, metadata || {});
    return res.json({ ok: true });
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
});

module.exports = router;

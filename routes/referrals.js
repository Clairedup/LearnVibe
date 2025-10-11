"use strict";

const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { createReferral, redeemReferral } = require('../services/referrals');
const mailer = require('../lib/mailer');
const { tutorInvitation } = require('../lib/emailTemplates');

// create a referral (referrer only)
router.post('/', authenticate, async (req, res) => {
  try{
    const referrerId = req.user.id;
    const { email } = req.body;
    const r = await createReferral(referrerId, email);
    // send invite email if email provided
    if (email){
      const mail = tutorInvitation({ name: email.split('@')[0], inviterName: req.user.name || req.user.email, referralCode: r.code, appUrl: process.env.APP_URL || 'http://localhost:3000' });
      try{ await mailer.sendMail({ to: email, subject: mail.subject, text: mail.text }); }catch(e){ console.warn('Failed to send referral email', e.message || e) }
    }
    return res.status(201).json(r);
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
});

// redeem a referral (called during signup)
router.post('/redeem', async (req, res) => {
  try{
    const { code, userId } = req.body;
    const r = await redeemReferral(code, userId);
    return res.json(r);
  }catch(err){ console.error(err); return res.status(400).json({ error: err.message || 'Invalid' }); }
});

module.exports = router;

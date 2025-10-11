"use strict";

const { Referral, User } = require('../models');
const crypto = require('crypto');

async function generateCode(email, length = 8){
  const seed = `${email || ''}-${Date.now()}-${Math.random()}`;
  return crypto.createHash('sha256').update(seed).digest('hex').slice(0, length).toUpperCase();
}

async function createReferral(referrerId, referredEmail = null){
  const code = await generateCode(referredEmail || `${referrerId}`);
  const r = await Referral.create({ code, referrerId, referredEmail });
  return r;
}

async function redeemReferral(code, newUserId){
  const r = await Referral.findOne({ where: { code } });
  if (!r) throw new Error('Invalid referral code');
  if (r.redeemedById) throw new Error('Referral already redeemed');
  r.redeemedById = newUserId;
  // Mark reward given here or handle via separate accounting
  r.rewardGiven = true;
  await r.save();
  // Optionally reward referrer (e.g., increment credits) - left as a hook
  return r;
}

module.exports = { createReferral, redeemReferral };

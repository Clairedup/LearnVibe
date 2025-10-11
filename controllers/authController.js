'use strict';

const jwt = require('jsonwebtoken');
const { User } = require('../models');
const bcrypt = require('bcrypt');
const mailer = require('../lib/mailer');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

exports.signup = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });

    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(409).json({ error: 'Email already in use' });

  const user = await User.create({ name, email, password, role });

  // Create email verification token
  // decrypt email for token
  const emailPlain = user.getEmail ? user.getEmail() : user.email;
  const token = jwt.sign({ id: user.id, email: emailPlain }, JWT_SECRET, { expiresIn: '1d' });
    const verifyUrl = `${process.env.APP_URL || 'http://localhost:3000'}/auth/verify?token=${token}`;

    // send verification email (best-effort)
    mailer.sendMail({
      to: emailPlain,
      subject: 'Verify your LearnVibe account',
      text: `Click to verify: ${verifyUrl}`
    }).catch(err => console.warn('Email send failed', err.message || err));

    // record analytics
    try{ const { record } = require('../services/analytics'); record('sign_up', user.id, { role: user.role }); }catch(e){ /* ignore */ }

    return res.status(201).json({ message: 'User created. Please verify your email.', user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' });

    // lookup by emailHash
    const crypto = require('crypto');
    const emailHash = crypto.createHash('sha256').update(email.toLowerCase()).digest('hex');
    const user = await User.findOne({ where: { emailHash } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await user.validPassword(password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    if (!user.verified) return res.status(403).json({ error: 'Email not verified' });

  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    return res.json({ token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal error' });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).json({ error: 'Missing token' });
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findByPk(payload.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.verified = true;
    await user.save();
    return res.json({ message: 'Email verified' });
  } catch (err) {
    console.error(err);
    return res.status(400).json({ error: 'Invalid or expired token' });
  }
};

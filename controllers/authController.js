const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const mailer = require('../lib/mailer');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// Register / signup
exports.register = async (req, res) => {
  try {
    const { name, email, password, role = 'learner' } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email_password_required' });
    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(409).json({ error: 'email_exists' });
  const user = await User.create({ name, email, password, role });

    // send verification email (best-effort)
    try{
      const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1d' });
      const verifyUrl = `${process.env.APP_URL || 'http://localhost:3000'}/auth/verify?token=${token}`;
      mailer.sendMail({ to: user.email, subject: 'Verify your account', text: `Verify: ${verifyUrl}` }).catch(()=>{});
    }catch(e){ /* ignore email errors */ }

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    res.status(201).json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal_error' });
  }
};

// Login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email_password_required' });
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(401).json({ error: 'invalid_credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash || user.password);
    if (!ok) return res.status(401).json({ error: 'invalid_credentials' });
    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal_error' });
  }
};

// Request password reset (dev-friendly: returns token)
exports.requestPasswordReset = async (req, res) => {
  try{
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'email_required' });
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(404).json({ error: 'not_found' });
    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '1h' });
    // In prod: email token
    res.json({ ok: true, resetToken: token });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
};

// Reset password
exports.resetPassword = async (req, res) => {
  try{
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ error: 'token_and_password_required' });
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findByPk(payload.id);
    if (!user) return res.status(404).json({ error: 'not_found' });
    user.passwordHash = await bcrypt.hash(password, 10);
    await user.save();
    res.json({ ok: true });
  }catch(e){ console.error(e); res.status(400).json({ error: 'invalid_token' }); }
};

// Verify email
exports.verifyEmail = async (req, res) => {
  try{
    const { token } = req.query;
    if (!token) return res.status(400).json({ error: 'missing_token' });
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findByPk(payload.id);
    if (!user) return res.status(404).json({ error: 'not_found' });
    user.verified = true;
    await user.save();
    res.json({ ok: true });
  }catch(e){ console.error(e); res.status(400).json({ error: 'invalid_or_expired_token' }); }
};

// Me endpoint
exports.me = async (req, res) => {
  try{
    if (!req.user) return res.status(401).json({ error: 'not_authenticated' });
    return res.json({ id: req.user.id, name: req.user.name, email: req.user.getEmail(), role: req.user.role });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'internal_error' }); }
};


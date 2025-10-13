const { User } = require('../models');

exports.create = async (req, res) => {
  try{
    const { email, name, role } = req.body;
    if (!email) return res.status(400).json({ error: 'email_required' });
    const user = await User.create({ email, name, role });
    res.status(201).json(user);
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
};

exports.get = async (req, res) => {
  try{ const u = await User.findByPk(req.params.id); if (!u) return res.status(404).json({ error: 'not_found' }); res.json(u); }catch(e){ res.status(500).json({ error: 'internal_error' }); }
};

exports.list = async (req, res) => {
  try{ const limit = parseInt(req.query.limit||'25'); const offset = parseInt(req.query.offset||'0'); const users = await User.findAll({ limit, offset }); res.json(users); }catch(e){ res.status(500).json({ error: 'internal_error' }); }
};

exports.update = async (req, res) => {
  try{ const u = await User.findByPk(req.params.id); if (!u) return res.status(404).json({ error: 'not_found' }); await u.update(req.body); res.json(u); }catch(e){ res.status(500).json({ error: 'internal_error' }); }
};

exports.delete = async (req, res) => {
  try{ const u = await User.findByPk(req.params.id); if (!u) return res.status(404).json({ error: 'not_found' }); await u.destroy(); res.json({ ok: true }); }catch(e){ res.status(500).json({ error: 'internal_error' }); }
};

exports.acceptTos = async (req, res) => {
  try{
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'unauthenticated' });
    user.tosAcceptedAt = new Date();
    await user.save();
    return res.json({ ok: true, tosAcceptedAt: user.tosAcceptedAt });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'internal_error' }); }
};

const { User } = require('../models');

exports.index = async (req, res) => {
  const items = await User.findAll({ where: { role: 'student' } });
  res.json(items);
};
exports.show = async (req, res) => {
  const u = await User.findByPk(req.params.id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  res.json(u);
};
exports.create = async (req, res) => {
  const { name, email, password } = req.body;
  const existing = await User.findOne({ where: { email } });
  if (existing) return res.status(409).json({ error: 'email_exists' });
  const u = await User.create({ name, email, password, role: 'student' });
  res.status(201).json(u);
};
exports.update = async (req, res) => {
  const u = await User.findByPk(req.params.id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  Object.assign(u, req.body);
  await u.save();
  res.json(u);
};
exports.del = async (req, res) => {
  const u = await User.findByPk(req.params.id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  await u.destroy();
  res.json({ ok: true });
};

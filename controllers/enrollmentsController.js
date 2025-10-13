const { Enrollment } = require('../models');

exports.create = async (req, res) => {
  try{
    const { userId, schoolId } = req.body;
    if (!userId || !schoolId) return res.status(400).json({ error: 'missing_fields' });
    const e = await Enrollment.create({ userId, schoolId });
    res.status(201).json(e);
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
};

exports.list = async (req, res) => {
  try{ const limit = parseInt(req.query.limit||'25'); const items = await Enrollment.findAll({ limit }); res.json(items); }catch(e){ res.status(500).json({ error: 'internal_error' }); }
};

exports.delete = async (req, res) => {
  try{ const id = req.params.id; const e = await Enrollment.findByPk(id); if (!e) return res.status(404).json({ error: 'not_found' }); await e.destroy(); res.json({ ok: true }); }catch(e){ res.status(500).json({ error: 'internal_error' }); }
};

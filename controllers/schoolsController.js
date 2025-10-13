const { School } = require('../models');

exports.create = async (req, res) => {
  try{ const { name } = req.body; if (!name) return res.status(400).json({ error: 'name_required' }); const s = await School.create(req.body); res.status(201).json(s); }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
};

exports.list = async (req, res) => { try{ const schools = await School.findAll({ limit: parseInt(req.query.limit||'25') }); res.json(schools); }catch(e){ res.status(500).json({ error: 'internal_error' }); } };

exports.get = async (req, res) => { try{ const s = await School.findByPk(req.params.id); if (!s) return res.status(404).json({ error: 'not_found' }); res.json(s); }catch(e){ res.status(500).json({ error: 'internal_error' }); } };

exports.update = async (req, res) => { try{ const s = await School.findByPk(req.params.id); if (!s) return res.status(404).json({ error: 'not_found' }); await s.update(req.body); res.json(s); }catch(e){ res.status(500).json({ error: 'internal_error' }); } };

exports.delete = async (req, res) => { try{ const s = await School.findByPk(req.params.id); if (!s) return res.status(404).json({ error: 'not_found' }); await s.destroy(); res.json({ ok: true }); }catch(e){ res.status(500).json({ error: 'internal_error' }); } };

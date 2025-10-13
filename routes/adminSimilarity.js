const express = require('express');
const router = express.Router();
const { Similarity } = require('../models');

// lightweight role middleware - in future replace with proper auth system
function requireAdmin(req, res, next){
  // For now: allow if X-Admin header present or NODE_ENV=test
  if (process.env.NODE_ENV === 'test' || req.get('X-Admin') === 'true') return next();
  return res.status(403).json({ error: 'forbidden' });
}

// List recent similarities (paginated)
router.get('/', async (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const offset = parseInt(req.query.offset) || 0;
  const items = await Similarity.findAll({ limit, offset, order: [['score', 'DESC']] });
  res.json({ data: items });
});

// Mark similarity as reviewed (placeholder)
router.post('/:id/review', requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { action, moderatorId } = req.body; // action = 'approve' | 'reject'
  const sim = await Similarity.findByPk(id);
  if (!sim) return res.status(404).json({ error: 'not_found' });
  sim.reviewed = true;
  sim.moderatorId = moderatorId || req.get('X-Moderator-Id') || null;
  await sim.save();
  // store action in future moderation table
  res.json({ ok: true, id: sim.id, action });
});

module.exports = router;

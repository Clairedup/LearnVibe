const { Notification } = require('../models');

exports.listForUser = async (req, res) => {
  try{
    const userId = req.user ? req.user.id : null;
    const items = await Notification.findAll({ where: { userId }, order: [['createdAt','DESC']] });
    return res.json(items);
  }catch(e){ console.error(e); return res.status(500).json({ error: 'Internal error' }); }
}

exports.markRead = async (req, res) => {
  try{
    const { id } = req.params;
    const n = await Notification.findByPk(id);
    if (!n) return res.status(404).json({ error: 'Not found' });
    n.read = true; await n.save();
    return res.json(n);
  }catch(e){ console.error(e); return res.status(500).json({ error: 'Internal error' }); }
}

const { User } = require('../models');

exports.requestRole = async (req, res) => {
  try{
    const { role } = req.body;
    if (!role) return res.status(400).json({ error: 'role_required' });
    // In prod: create a RoleRequest record for admin review; for now, attach to user (dev-friendly)
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ error: 'user_not_found' });
    // If already has role, noop
    const roles = Array.isArray(user.role) ? user.role : [user.role];
    if (roles.includes(role)) return res.json({ ok: true, message: 'already_has_role' });
    // For dev: append role
    const newRoles = Array.from(new Set(roles.concat([role])));
    user.role = newRoles;
    await user.save();
    return res.json({ ok: true, roles: newRoles });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
};

exports.assignRole = async (req, res) => {
  try{
    const { userId, role } = req.body;
    if (!userId || !role) return res.status(400).json({ error: 'missing_fields' });
    const u = await User.findByPk(userId);
    if (!u) return res.status(404).json({ error: 'user_not_found' });
    const roles = Array.isArray(u.role) ? u.role : [u.role];
    const newRoles = Array.from(new Set(roles.concat([role])));
    u.role = newRoles; await u.save();
    return res.json({ ok: true, roles: newRoles });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
};

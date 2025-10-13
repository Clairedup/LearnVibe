module.exports = {
  requireRole: (role) => {
    return (req, res, next) => {
      if (!req.user) return res.status(401).json({ error: 'unauthenticated' });
      const roles = Array.isArray(req.user.role) ? req.user.role : [req.user.role];
      if (roles.includes(role) || roles.includes('admin')) return next();
      return res.status(403).json({ error: 'forbidden' });
    };
  },
  allowRoles: (rolesAllowed) => {
    return (req, res, next) => {
      if (!req.user) return res.status(401).json({ error: 'unauthenticated' });
      const roles = Array.isArray(req.user.role) ? req.user.role : [req.user.role];
      if (rolesAllowed.some(r => roles.includes(r)) || roles.includes('admin')) return next();
      return res.status(403).json({ error: 'forbidden' });
    };
  }
};

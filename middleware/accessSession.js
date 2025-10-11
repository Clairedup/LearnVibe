module.exports = (req, res, next) => {
  // prefer explicit header x-session-id, otherwise fall back to req.cookies.session or generate a short id
  const header = req.headers['x-session-id'];
  if (header) { req.sessionID = header; return next(); }
  try{
    // express doesn't automatically parse cookies unless cookie-parser is used; try basic parse
    const cookie = req.headers.cookie;
    if (cookie){
      const parts = cookie.split(';').map(s=>s.trim());
      for (const p of parts){
        if (p.startsWith('session=')){
          req.sessionID = decodeURIComponent(p.split('=')[1]);
          return next();
        }
      }
    }
  }catch(e){}
  // fallback: short generated id
  req.sessionID = 's-' + Math.random().toString(36).slice(2,10);
  return next();
};

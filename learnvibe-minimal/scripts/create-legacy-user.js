const sequelize = require('../backend/db');
const defineUser = require('../backend/models/user');
const crypto = require('crypto');
(async ()=>{
  await sequelize.authenticate();
  const User = defineUser(sequelize);
  await sequelize.sync();
  const email = 'legacy.tutor@example.com';
  const name = 'legacy.tutor';
  const role = 'tutor';
  const sha = crypto.createHash('sha256').update('password').digest('hex');
  const existing = await User.findOne({ where: { email } });
  if (existing){
    console.log('user exists', existing.id); process.exit(0);
  }
  const u = await User.create({ name, email, password_hash: sha, role });
  console.log('created legacy user', u.id, u.email);
  process.exit(0);
})();

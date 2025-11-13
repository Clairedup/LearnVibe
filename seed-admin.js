const bcrypt = require('bcrypt');
const sequelize = require('./learnvibe-minimal/backend/db');
const defineUser = require('./learnvibe-minimal/backend/models/user');

async function main(){
  try{
    await sequelize.authenticate();
    const User = defineUser(sequelize);
    // ensure tables exist without forcing destructive changes
    await sequelize.sync();

    const email = 'admin@example.com';
    const existing = await User.findOne({ where: { email } });
    if (existing){
      console.log(`Admin user already exists: ${email}`);
      return;
    }

    const password = 'SecurePassword123!';
    const password_hash = bcrypt.hashSync(password, 10);
    await User.create({ name: 'Admin User', email, password_hash, role: 'admin' });
    console.log(`Admin user created: ${email}`);
  }catch(e){
    console.error('Failed to seed admin user', e);
    process.exitCode = 1;
  }finally{
    try{ await sequelize.close(); }catch(e){}
  }
}

if (require.main === module) main();

module.exports = main;

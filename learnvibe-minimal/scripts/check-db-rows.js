const sequelize = require('../backend/db');
const defineUser = require('../backend/models/user');
const defineResource = require('../backend/models/resource');

(async ()=>{
  try{
    await sequelize.authenticate();
    const User = defineUser(sequelize);
    const Resource = defineResource(sequelize);
    const users = await User.findAll({ attributes: ['id','name','email','role','password_hash','createdAt'] });
    const resources = await Resource.findAll({ attributes: ['id','filename','original_name','filehash','upload_time','tutor_id'] });
    console.log('USERS:');
    console.log(JSON.stringify(users.map(u=>u.toJSON()), null, 2));
    console.log('\nRESOURCES:');
    console.log(JSON.stringify(resources.map(r=>r.toJSON()), null, 2));
    process.exit(0);
  }catch(e){ console.error(e); process.exit(1); }
})();

const sequelize = require('../backend/db');
const defineResource = require('../backend/models/resource');
(async ()=>{
  try{
    await sequelize.authenticate();
    const Resource = defineResource(sequelize);
    const rows = await Resource.findAll();
    console.log('count', rows.length);
    for (const r of rows){
      console.log(r.toJSON());
    }
    process.exit(0);
  }catch(e){
    console.error(e); process.exit(1);
  }
})();

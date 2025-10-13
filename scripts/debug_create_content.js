const { Content, sequelize } = require('../models');
(async ()=>{
  try{
    process.env.NODE_ENV = 'test';
    await sequelize.sync({ force: true });
    const existing = await Content.create({ title: 'existing', filename: 'f.txt', link: '/uploads/f.txt', fileType: 'text/plain', subjectId: '00000000-0000-0000-0000-000000000000' });
    console.log('created', existing.toJSON());
    process.exit(0);
  }catch(e){
    console.error('error creating content:', e && e.message, e);
    process.exit(2);
  }
})();

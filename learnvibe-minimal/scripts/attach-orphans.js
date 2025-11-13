const sequelize = require('../backend/db');
const defineUser = require('../backend/models/user');
const defineSubject = require('../backend/models/subject');
const defineTutorSubject = require('../backend/models/tutorSubject');
const defineResource = require('../backend/models/resource');
const defineResourceSubject = require('../backend/models/resourceSubject');

(async ()=>{
  await sequelize.authenticate();
  const User = defineUser(sequelize);
  const Subject = defineSubject(sequelize);
  const TutorSubject = defineTutorSubject(sequelize);
  const Resource = defineResource(sequelize);
  const ResourceSubject = defineResourceSubject(sequelize);

  // associations (match app.js)
  User.belongsToMany(Subject, { through: TutorSubject });
  Subject.belongsToMany(User, { through: TutorSubject });
  Resource.belongsToMany(Subject, { through: ResourceSubject });
  Subject.belongsToMany(Resource, { through: ResourceSubject });

  await sequelize.sync();

  const math = await Subject.findOne({ where: { name: 'Math' } });
  if (!math){
    console.log('No Math subject found, skipping');
    process.exit(0);
  }

  const orphans = await Resource.findAll({ include: [{ model: Subject } ] });
  const attach = [];
  for(const r of orphans){
    const subs = await r.getSubjects();
    if (!subs || subs.length===0){
      console.log('Attaching resource', r.id, r.original_name, 'to Math');
      await r.addSubject(math);
      attach.push({ id: r.id, filename: r.filename, original_name: r.original_name });
    }
  }
  console.log('Attached count', attach.length);
  process.exit(0);
})();

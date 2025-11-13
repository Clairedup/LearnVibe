// Idempotent seeder for learnvibe-minimal
// Creates an admin user and DBE phases/grades
require('dotenv').config();
const sequelize = require('../backend/db');
const defineUser = require('../backend/models/user');
const definePhase = require('../backend/models/phase');
const defineGrade = require('../backend/models/grade');

async function run(){
  const User = defineUser(sequelize);
  const Phase = definePhase(sequelize);
  const Grade = defineGrade(sequelize);

  // associations needed for convenience
  Phase.hasMany(Grade, { foreignKey: 'phase_id' });
  Grade.belongsTo(Phase, { foreignKey: 'phase_id' });

  await sequelize.authenticate();
  // ensure tables exist (non-destructive)
  await sequelize.sync();

  // create admin user if missing
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@learnvibe.local';
  const adminName = process.env.SEED_ADMIN_NAME || 'LearnVibe Admin';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'change-this-password';

  const existing = await User.findOne({ where: { email: adminEmail } });
  if (existing){
    console.log('Admin user already exists:', adminEmail);
  }else{
    const hash = require('bcryptjs').hashSync(String(adminPassword), 10);
    const u = await User.create({ name: adminName, email: adminEmail, password_hash: hash, role: 'admin' });
    console.log('Created admin user:', u.email, u.id);
  }

  // DBE phases and grades seed
  const seeds = [
    { name: 'Foundation Phase', grades: ['Grade R','Grade 1','Grade 2','Grade 3'] },
    { name: 'Intermediate Phase', grades: ['Grade 4','Grade 5','Grade 6'] },
    { name: 'Senior Phase', grades: ['Grade 7','Grade 8','Grade 9'] },
    { name: 'Further Education and Training', grades: ['Grade 10','Grade 11','Grade 12'] }
  ];

  for (const s of seeds){
    const [phase] = await Phase.findOrCreate({ where: { name: s.name }, defaults: { name: s.name } });
    console.log('Phase ensured:', phase.name);
    for (const gname of s.grades){
      const [g] = await Grade.findOrCreate({ where: { name: gname, phase_id: phase.id }, defaults: { name: gname, phase_id: phase.id } });
      console.log('  Grade ensured:', g.name);
    }
  }

  console.log('Seeding complete.');
  await sequelize.close();
}

run().catch(e => { console.error('Seeder error', e); process.exit(1); });

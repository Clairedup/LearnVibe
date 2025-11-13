const sequelize = require('../backend/db');
const definePhase = require('../backend/models/phase');
const defineGrade = require('../backend/models/grade');

const Phase = definePhase(sequelize);
const Grade = defineGrade(sequelize);

// associate grade -> phase
Grade.belongsTo(Phase, { foreignKey: 'phase_id' });
Phase.hasMany(Grade, { foreignKey: 'phase_id' });

async function seed(){
  await sequelize.authenticate();
  await sequelize.sync();

  const phases = [
    { key: 'foundation', name: 'Foundation Phase', grades: ['R','1','2','3'] },
    { key: 'intermediate', name: 'Intermediate Phase', grades: ['4','5','6'] },
    { key: 'senior', name: 'Senior Phase', grades: ['7','8','9'] },
    { key: 'fet', name: 'Further Education and Training (FET)', grades: ['10','11','12'] }
  ];

  for (const p of phases){
    const [phase] = await Phase.findOrCreate({ where: { name: p.name }, defaults: { name: p.name } });
    console.log('phase:', phase.name);
    for (const gname of p.grades){
      const [grade] = await Grade.findOrCreate({ where: { name: gname, phase_id: phase.id }, defaults: { name: gname, phase_id: phase.id } });
      console.log('  grade:', grade.name);
    }
  }

  console.log('Seeding phases and grades complete');
  process.exit(0);
}

seed().catch(e => { console.error('Failed to seed phases/grades', e); process.exit(2); });

"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (!await exists('resources')) return;
    const desc = await queryInterface.describeTable('resources');
    if (!desc.title) await queryInterface.addColumn('resources', 'title', { type: Sequelize.STRING, allowNull: true });
    if (!desc.description) await queryInterface.addColumn('resources', 'description', { type: Sequelize.TEXT, allowNull: true });
    if (!desc.price) await queryInterface.addColumn('resources', 'price', { type: Sequelize.DECIMAL(10,2), allowNull: true });
    if (!desc.grade_id) {
      await queryInterface.addColumn('resources', 'grade_id', { type: Sequelize.UUID, allowNull: true });
      try{ await queryInterface.addConstraint('resources', { fields: ['grade_id'], type: 'foreign key', name: 'resources_grade_id_fkey', references: { table: 'grades', field: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' }); }catch(e){}
    }
    // ensure tutor_id and subject_id constraints
    if (desc.tutor_id){ try{ await queryInterface.addConstraint('resources', { fields: ['tutor_id'], type: 'foreign key', name: 'resources_tutor_id_fkey', references: { table: 'users', field: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' }); }catch(e){} }
    if (desc.subject_id){ try{ await queryInterface.addConstraint('resources', { fields: ['subject_id'], type: 'foreign key', name: 'resources_subject_id_fkey', references: { table: 'subjects', field: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' }); }catch(e){} }
  },
  async down(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (!await exists('resources')) return;
    const desc = await queryInterface.describeTable('resources');
    if (desc.grade_id) try{ await queryInterface.removeColumn('resources','grade_id'); }catch(e){}
    if (desc.price) try{ await queryInterface.removeColumn('resources','price'); }catch(e){}
    if (desc.description) try{ await queryInterface.removeColumn('resources','description'); }catch(e){}
    if (desc.title) try{ await queryInterface.removeColumn('resources','title'); }catch(e){}
  }
};

"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };

    if (!await exists('phases')){
      await queryInterface.createTable('phases', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
        name: { type: Sequelize.STRING, allowNull: false, unique: true },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
    }

    if (!await exists('grades')){
      await queryInterface.createTable('grades', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
        name: { type: Sequelize.STRING, allowNull: false },
        phase_id: { type: Sequelize.UUID, allowNull: true },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
      try{ await queryInterface.addConstraint('grades', { fields: ['phase_id'], type: 'foreign key', name: 'grades_phase_id_fkey', references: { table: 'phases', field: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' }); }catch(e){}
    }

    // ensure subjects table has phase_id and grade_id
    if (await exists('subjects')){
      const desc = await queryInterface.describeTable('subjects');
      if (!desc.phase_id) await queryInterface.addColumn('subjects', 'phase_id', { type: Sequelize.UUID, allowNull: true });
      if (!desc.grade_id) await queryInterface.addColumn('subjects', 'grade_id', { type: Sequelize.UUID, allowNull: true });
      try{ await queryInterface.addConstraint('subjects', { fields: ['phase_id'], type: 'foreign key', name: 'subjects_phase_id_fkey', references: { table: 'phases', field: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' }); }catch(e){}
      try{ await queryInterface.addConstraint('subjects', { fields: ['grade_id'], type: 'foreign key', name: 'subjects_grade_id_fkey', references: { table: 'grades', field: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' }); }catch(e){}
    }
  },

  async down(queryInterface, Sequelize) {
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (await exists('subjects')){
      const desc = await queryInterface.describeTable('subjects');
      if (desc.phase_id) try{ await queryInterface.removeColumn('subjects','phase_id'); }catch(e){}
      if (desc.grade_id) try{ await queryInterface.removeColumn('subjects','grade_id'); }catch(e){}
    }
    if (await exists('grades')){
      try{ await queryInterface.removeConstraint('grades','grades_phase_id_fkey'); }catch(e){}
      await queryInterface.dropTable('grades');
    }
    if (await exists('phases')) await queryInterface.dropTable('phases');
  }
};

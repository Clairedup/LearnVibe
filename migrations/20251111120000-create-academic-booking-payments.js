"use strict";

/**
 * Migration: create phases, grades, add resource metadata columns, and create availability, booking, payment tables.
 * Non-destructive: checks for existing tables/columns and only creates when missing.
 */

module.exports = {
  async up (queryInterface, Sequelize) {
    const tableExists = async (name) => {
      try{
        await queryInterface.describeTable(name);
        return true;
      }catch(e){
        return false;
      }
    };

    // 1) phases
    if (!await tableExists('phases')){
      await queryInterface.createTable('phases', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('(lower(hex(randomblob(16))))'), primaryKey: true },
        name: { type: Sequelize.STRING, allowNull: false, unique: true },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
    }

    // 2) grades
    if (!await tableExists('grades')){
      await queryInterface.createTable('grades', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('(lower(hex(randomblob(16))))'), primaryKey: true },
        name: { type: Sequelize.STRING, allowNull: false },
        phase_id: { type: Sequelize.UUID, allowNull: true },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
      // add FK grade.phase_id -> phases.id
      try{
        await queryInterface.addConstraint('grades', {
          fields: ['phase_id'],
          type: 'foreign key',
          name: 'grades_phase_id_fkey',
          references: { table: 'phases', field: 'id' },
          onDelete: 'SET NULL',
          onUpdate: 'CASCADE'
        });
      }catch(e){ /* ignore if constraint exists */ }
    }

    // 3) resources: add columns title, description, price, grade_id if missing
    if (await tableExists('resources')){
      const desc = await queryInterface.describeTable('resources');
      if (!desc.title){
        await queryInterface.addColumn('resources', 'title', { type: Sequelize.STRING, allowNull: true });
      }
      if (!desc.description){
        await queryInterface.addColumn('resources', 'description', { type: Sequelize.TEXT, allowNull: true });
      }
      if (!desc.price){
        await queryInterface.addColumn('resources', 'price', { type: Sequelize.DECIMAL(10,2), allowNull: true });
      }
      if (!desc.grade_id){
        await queryInterface.addColumn('resources', 'grade_id', { type: Sequelize.UUID, allowNull: true });
        try{
          await queryInterface.addConstraint('resources', {
            fields: ['grade_id'],
            type: 'foreign key',
            name: 'resources_grade_id_fkey',
            references: { table: 'grades', field: 'id' },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
          });
        }catch(e){ }
      }
      // ensure tutor_id and subject_id constraints exist if columns present
      if (desc.tutor_id){
        try{
          await queryInterface.addConstraint('resources', {
            fields: ['tutor_id'],
            type: 'foreign key',
            name: 'resources_tutor_id_fkey',
            references: { table: 'users', field: 'id' },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
          });
        }catch(e){}
      }
      if (desc.subject_id){
        try{
          await queryInterface.addConstraint('resources', {
            fields: ['subject_id'],
            type: 'foreign key',
            name: 'resources_subject_id_fkey',
            references: { table: 'subjects', field: 'id' },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
          });
        }catch(e){}
      }
    }

    // 4) availabilities
    if (!await tableExists('availabilities')){
      await queryInterface.createTable('availabilities', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('(lower(hex(randomblob(16))))'), primaryKey: true },
        tutor_id: { type: Sequelize.UUID, allowNull: false },
        date: { type: Sequelize.DATEONLY, allowNull: false },
        start_time: { type: Sequelize.STRING, allowNull: false },
        end_time: { type: Sequelize.STRING, allowNull: false },
        is_booked: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
      try{
        await queryInterface.addConstraint('availabilities', {
          fields: ['tutor_id'],
          type: 'foreign key',
          name: 'availabilities_tutor_id_fkey',
          references: { table: 'users', field: 'id' },
          onDelete: 'CASCADE',
          onUpdate: 'CASCADE'
        });
      }catch(e){}
    }

    // 5) bookings
    if (!await tableExists('bookings')){
      await queryInterface.createTable('bookings', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('(lower(hex(randomblob(16))))'), primaryKey: true },
        tutor_id: { type: Sequelize.UUID, allowNull: false },
        student_id: { type: Sequelize.UUID, allowNull: false },
        date: { type: Sequelize.DATEONLY, allowNull: false },
        start_time: { type: Sequelize.STRING, allowNull: false },
        end_time: { type: Sequelize.STRING, allowNull: false },
        status: { type: Sequelize.ENUM('pending','confirmed','completed','cancelled'), allowNull: false, defaultValue: 'confirmed' },
        payment_status: { type: Sequelize.STRING, allowNull: false, defaultValue: 'pending' },
        availability_id: { type: Sequelize.UUID, allowNull: true },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
      try{
        await queryInterface.addConstraint('bookings', {
          fields: ['tutor_id'], type: 'foreign key', name: 'bookings_tutor_id_fkey', references: { table: 'users', field: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE'
        });
      }catch(e){}
      try{
        await queryInterface.addConstraint('bookings', {
          fields: ['student_id'], type: 'foreign key', name: 'bookings_student_id_fkey', references: { table: 'users', field: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE'
        });
      }catch(e){}
      try{
        await queryInterface.addConstraint('bookings', {
          fields: ['availability_id'], type: 'foreign key', name: 'bookings_availability_id_fkey', references: { table: 'availabilities', field: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE'
        });
      }catch(e){}
    }

    // 6) payments
    if (!await tableExists('payments')){
      await queryInterface.createTable('payments', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('(lower(hex(randomblob(16))))'), primaryKey: true },
        booking_id: { type: Sequelize.UUID, allowNull: false },
        tutor_amount: { type: Sequelize.DECIMAL(10,2), allowNull: false },
        platform_amount: { type: Sequelize.DECIMAL(10,2), allowNull: false },
        total_amount: { type: Sequelize.DECIMAL(10,2), allowNull: false },
        status: { type: Sequelize.ENUM('pending','completed','failed'), allowNull: false, defaultValue: 'completed' },
        timestamp: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
      try{
        await queryInterface.addConstraint('payments', {
          fields: ['booking_id'], type: 'foreign key', name: 'payments_booking_id_fkey', references: { table: 'bookings', field: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE'
        });
      }catch(e){}
    }

    // Optional: seed standard DBE phases & grades if phases table empty
    try{
      const [phaseCountRes] = await queryInterface.sequelize.query("SELECT COUNT(*) as count FROM phases;");
      const phaseCount = phaseCountRes && phaseCountRes[0] ? parseInt(phaseCountRes[0].count || phaseCountRes[0].COUNT || 0) : 0;
      if (phaseCount === 0){
        const phases = [
          { name: 'Foundation Phase', createdAt: new Date(), updatedAt: new Date() },
          { name: 'Intermediate Phase', createdAt: new Date(), updatedAt: new Date() },
          { name: 'Senior Phase', createdAt: new Date(), updatedAt: new Date() },
          { name: 'FET', createdAt: new Date(), updatedAt: new Date() }
        ];
        await queryInterface.bulkInsert('phases', phases);
        // insert grades for each phase
        const phasesRows = await queryInterface.sequelize.query("SELECT id, name FROM phases;");
        const rows = phasesRows && phasesRows[0] ? phasesRows[0] : [];
        for (const r of rows){
          let grades = [];
          if (r.name.includes('Foundation')) grades = ['R','1','2','3'];
          else if (r.name.includes('Intermediate')) grades = ['4','5','6'];
          else if (r.name.includes('Senior')) grades = ['7','8','9'];
          else if (r.name.includes('FET')) grades = ['10','11','12'];
          for (const g of grades){
            try{
              await queryInterface.bulkInsert('grades', [{ name: g, phase_id: r.id, createdAt: new Date(), updatedAt: new Date() }]);
            }catch(e){}
          }
        }
      }
    }catch(e){ /* ignore seeding errors */ }
  },

  async down (queryInterface, Sequelize) {
    // reverse order: drop payments, bookings, availabilities, grades, phases; remove resource columns
    const tableExists = async (name) => {
      try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; }
    };

    if (await tableExists('payments')){
      await queryInterface.dropTable('payments');
    }
    if (await tableExists('bookings')){
      await queryInterface.dropTable('bookings');
    }
    if (await tableExists('availabilities')){
      await queryInterface.dropTable('availabilities');
    }
    if (await tableExists('grades')){
      // remove constraint if exists
      try{ await queryInterface.removeConstraint('grades', 'grades_phase_id_fkey'); }catch(e){}
      await queryInterface.dropTable('grades');
    }
    if (await tableExists('phases')){
      await queryInterface.dropTable('phases');
    }
    // resources: remove added columns if exist
    if (await tableExists('resources')){
      const desc = await queryInterface.describeTable('resources');
      if (desc.grade_id){ try{ await queryInterface.removeColumn('resources', 'grade_id'); }catch(e){} }
      if (desc.price){ try{ await queryInterface.removeColumn('resources', 'price'); }catch(e){} }
      if (desc.description){ try{ await queryInterface.removeColumn('resources', 'description'); }catch(e){} }
      if (desc.title){ try{ await queryInterface.removeColumn('resources', 'title'); }catch(e){} }
    }
  }
};

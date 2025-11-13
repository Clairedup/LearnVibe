"use strict";

module.exports = {
  async up(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (!await exists('availabilities')){
      await queryInterface.createTable('availabilities', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
        tutor_id: { type: Sequelize.UUID, allowNull: false },
        date: { type: Sequelize.DATEONLY, allowNull: false },
        start_time: { type: Sequelize.STRING, allowNull: false },
        end_time: { type: Sequelize.STRING, allowNull: false },
        is_booked: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
      try{ await queryInterface.addConstraint('availabilities',{ fields:['tutor_id'], type:'foreign key', name:'availabilities_tutor_id_fkey', references:{ table:'users', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
    }

    if (!await exists('bookings')){
      await queryInterface.createTable('bookings', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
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
      try{ await queryInterface.addConstraint('bookings',{ fields:['tutor_id'], type:'foreign key', name:'bookings_tutor_id_fkey', references:{ table:'users', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
      try{ await queryInterface.addConstraint('bookings',{ fields:['student_id'], type:'foreign key', name:'bookings_student_id_fkey', references:{ table:'users', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
      try{ await queryInterface.addConstraint('bookings',{ fields:['availability_id'], type:'foreign key', name:'bookings_availability_id_fkey', references:{ table:'availabilities', field:'id' }, onDelete:'SET NULL', onUpdate:'CASCADE' }); }catch(e){}
    }

    if (!await exists('payments')){
      await queryInterface.createTable('payments', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
        booking_id: { type: Sequelize.UUID, allowNull: false },
        tutor_amount: { type: Sequelize.DECIMAL(10,2), allowNull: false },
        platform_amount: { type: Sequelize.DECIMAL(10,2), allowNull: false },
        total_amount: { type: Sequelize.DECIMAL(10,2), allowNull: false },
        status: { type: Sequelize.ENUM('pending','completed','failed'), allowNull: false, defaultValue: 'pending' },
        timestamp: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
      try{ await queryInterface.addConstraint('payments',{ fields:['booking_id'], type:'foreign key', name:'payments_booking_id_fkey', references:{ table:'bookings', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
    }
  },

  async down(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (await exists('payments')) await queryInterface.dropTable('payments');
    if (await exists('bookings')) await queryInterface.dropTable('bookings');
    if (await exists('availabilities')) await queryInterface.dropTable('availabilities');
  }
};

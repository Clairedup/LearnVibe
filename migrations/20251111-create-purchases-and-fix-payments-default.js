"use strict";

module.exports = {
  async up(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    // create purchases table if missing
    if (!await exists('purchases')){
      await queryInterface.createTable('purchases', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('(lower(hex(randomblob(16))))'), primaryKey: true },
        resource_id: { type: Sequelize.UUID, allowNull: false },
        buyer_id: { type: Sequelize.UUID, allowNull: false },
        payment_id: { type: Sequelize.UUID, allowNull: false },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
      try{ await queryInterface.addConstraint('purchases',{ fields:['resource_id'], type:'foreign key', name:'purchases_resource_id_fkey', references:{ table:'resources', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
      try{ await queryInterface.addConstraint('purchases',{ fields:['buyer_id'], type:'foreign key', name:'purchases_buyer_id_fkey', references:{ table:'users', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
      try{ await queryInterface.addConstraint('purchases',{ fields:['payment_id'], type:'foreign key', name:'purchases_payment_id_fkey', references:{ table:'payments', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
    }

    // ensure payments.status default is pending (some earlier migration created completed by mistake)
    if (await exists('payments')){
      const desc = await queryInterface.describeTable('payments');
      if (desc.status){
        try{
          // different dialects require different SQL; try a safe approach: alter column via query if supported
          // For SQLite, dropping and recreating enum isn't easy; instead leave existing values but set default via raw SQL where supported
          if (queryInterface.sequelize.getDialect() === 'postgres'){
            await queryInterface.sequelize.query("ALTER TABLE payments ALTER COLUMN status SET DEFAULT 'pending';");
          }
        }catch(e){ /* ignore if cannot alter */ }
      }
    }
  },

  async down(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (await exists('purchases')){
      try{ await queryInterface.removeConstraint('purchases','purchases_payment_id_fkey'); }catch(e){}
      try{ await queryInterface.removeConstraint('purchases','purchases_buyer_id_fkey'); }catch(e){}
      try{ await queryInterface.removeConstraint('purchases','purchases_resource_id_fkey'); }catch(e){}
      await queryInterface.dropTable('purchases');
    }
    // do not attempt to revert payments default
  }
};

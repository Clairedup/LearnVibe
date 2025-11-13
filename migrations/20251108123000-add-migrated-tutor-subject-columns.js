"use strict";

module.exports = {
  async up (queryInterface, Sequelize) {
    const dialect = queryInterface.sequelize.getDialect();
    // users.migrated_at (nullable) - add if Users table exists
    try{
      await queryInterface.describeTable('Users');
      await queryInterface.addColumn('Users', 'migrated_at', { type: Sequelize.DATE, allowNull: true });
    }catch(e){
      // Users table not present in this DB env; skip
      console.warn('Skipping Users.migrated_at: Users table not present in this DB.');
    }

    // subjects.tutor_id (add nullable first for safety) - add if Subjects table exists
    try{
      await queryInterface.describeTable('Subjects');
      await queryInterface.addColumn('Subjects', 'tutor_id', { type: Sequelize.UUID, allowNull: true });

      await queryInterface.addConstraint('Subjects', {
        fields: ['tutor_id'],
        type: 'foreign key',
        name: 'subjects_tutor_id_fkey',
        references: { table: 'Users', field: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE'
      });

      if (dialect !== 'sqlite'){
        await queryInterface.changeColumn('Subjects', 'tutor_id', { type: Sequelize.UUID, allowNull: false });
      }
    }catch(e){
      console.warn('Skipping Subjects.tutor_id changes: Subjects table not present.');
    }

    // resources.subject_id (add nullable first) - add if Resources or Uploads table exists
    try{
      // try Resources
      await queryInterface.describeTable('Resources');
      const resourcesTableName = 'Resources';
      await queryInterface.addColumn(resourcesTableName, 'subject_id', { type: Sequelize.UUID, allowNull: true });
      await queryInterface.addConstraint(resourcesTableName, {
        fields: ['subject_id'],
        type: 'foreign key',
        name: 'resources_subject_id_fkey',
        references: { table: 'Subjects', field: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
      });
      try{
        await queryInterface.addConstraint(resourcesTableName, {
          fields: ['tutor_id'],
          type: 'foreign key',
          name: 'resources_tutor_id_fkey',
          references: { table: 'Users', field: 'id' },
          onDelete: 'SET NULL',
          onUpdate: 'CASCADE'
        });
      }catch(e){ /* ignore if exists */ }
      if (dialect !== 'sqlite'){
        await queryInterface.changeColumn(resourcesTableName, 'subject_id', { type: Sequelize.UUID, allowNull: false });
      }
    }catch(e){
      // If Resources doesn't exist, try Uploads (older schema)
      try{
        await queryInterface.describeTable('Uploads');
        console.warn('Uploads table exists; skipping Resources.subject_id addition and leaving Uploads unchanged.');
      }catch(e2){
        console.warn('Skipping Resources.subject_id: Resources/Uploads table not present.');
      }
    }
  },

  async down (queryInterface, Sequelize) {
    // Remove constraints first (guarded)
    try{ await queryInterface.removeConstraint('resources', 'resources_tutor_id_fkey'); }catch(e){}
    try{ await queryInterface.removeConstraint('resources', 'resources_subject_id_fkey'); }catch(e){}
    try{ await queryInterface.removeConstraint('subjects', 'subjects_tutor_id_fkey'); }catch(e){}

    // Remove columns
    try{ await queryInterface.removeColumn('resources', 'subject_id'); }catch(e){}
    try{ await queryInterface.removeColumn('subjects', 'tutor_id'); }catch(e){}
    try{ await queryInterface.removeColumn('users', 'migrated_at'); }catch(e){}
  }
};

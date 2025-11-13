const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const isPostgres = sequelize.getDialect && sequelize.getDialect() === 'postgres';
  const UUID_DEFAULT = isPostgres ? sequelize.literal('gen_random_uuid()') : DataTypes.UUIDV4;
  const Subject = sequelize.define('Subject', {
    id: {
      type: DataTypes.UUID,
      defaultValue: UUID_DEFAULT,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    }
    ,
    // single tutor per subject
    tutor_id: {
      type: DataTypes.UUID,
      allowNull: false
    }
    ,
    // academic phase and optional grade
    phase_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    grade_id: {
      type: DataTypes.UUID,
      allowNull: true
    }
  }, {
    tableName: 'subjects',
    timestamps: true
  });

  return Subject;
};

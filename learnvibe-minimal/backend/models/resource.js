const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const isPostgres = sequelize.getDialect && sequelize.getDialect() === 'postgres';
  const UUID_DEFAULT = isPostgres ? sequelize.literal('gen_random_uuid()') : DataTypes.UUIDV4;

  const Resource = sequelize.define('Resource', {
    id: {
      type: DataTypes.UUID,
      defaultValue: UUID_DEFAULT,
      primaryKey: true
    },
    filename: {
      type: DataTypes.STRING,
      allowNull: false
    },
    original_name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    // optional human-friendly metadata
    title: {
      type: DataTypes.STRING,
      allowNull: true
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    upload_time: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    filehash: {
      type: DataTypes.STRING,
      allowNull: false
    },
    tutor_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    // associate resource with a specific subject
    subject_id: {
      type: DataTypes.UUID,
      allowNull: false
    }
    ,
    // grade for which this resource applies
    grade_id: {
      type: DataTypes.UUID,
      allowNull: true
    }
    ,
    // optional price for paid resources
    price: {
      type: DataTypes.DECIMAL(10,2),
      allowNull: true,
      defaultValue: 0
    }
  }, {
    tableName: 'resources',
    timestamps: false
  });

  return Resource;
};

'use strict';

module.exports = (sequelize, DataTypes) => {
  const School = sequelize.define('School', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    province: {
      type: DataTypes.STRING,
      allowNull: true
    },
    allowedSubjects: {
      type: DataTypes.ARRAY(DataTypes.UUID),
      allowNull: true,
      comment: 'Array of Subject IDs allowed in this school'
    },
    verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  }, {
    tableName: 'Schools'
  });

  School.associate = function(models) {
    School.belongsToMany(models.User, { through: models.Enrollment, foreignKey: 'schoolId', as: 'users' });
  };

  return School;
};

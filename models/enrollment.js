'use strict';

module.exports = (sequelize, DataTypes) => {
  const Enrollment = sequelize.define('Enrollment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    schoolId: {
      type: DataTypes.UUID,
      allowNull: false
    }
  }, {
    tableName: 'Enrollments'
  });

  Enrollment.associate = function(models) {
    Enrollment.belongsTo(models.User, { foreignKey: 'userId' });
    Enrollment.belongsTo(models.School, { foreignKey: 'schoolId' });
    Enrollment.belongsToMany(models.Subject, { through: models.EnrollmentSubject, foreignKey: 'enrollmentId', as: 'subjects' });
  };

  return Enrollment;
};

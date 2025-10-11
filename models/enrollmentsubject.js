'use strict';

module.exports = (sequelize, DataTypes) => {
  const EnrollmentSubject = sequelize.define('EnrollmentSubject', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    enrollmentId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    subjectId: {
      type: DataTypes.UUID,
      allowNull: false
    }
  }, {
    tableName: 'EnrollmentSubjects'
  });

  EnrollmentSubject.associate = function(models) {
    EnrollmentSubject.belongsTo(models.Enrollment, { foreignKey: 'enrollmentId' });
    EnrollmentSubject.belongsTo(models.User, { foreignKey: 'userId' });
    EnrollmentSubject.belongsTo(models.Subject, { foreignKey: 'subjectId' });
  };

  return EnrollmentSubject;
};

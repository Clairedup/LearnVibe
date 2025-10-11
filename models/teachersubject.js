'use strict';

module.exports = (sequelize, DataTypes) => {
  const TeacherSubject = sequelize.define('TeacherSubject', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    teacherId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    subjectId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    schoolId: {
      type: DataTypes.UUID,
      allowNull: true
    }
  }, {
    tableName: 'TeacherSubjects'
  });

  TeacherSubject.associate = function(models) {
    TeacherSubject.belongsTo(models.User, { foreignKey: 'teacherId', as: 'teacher' });
    TeacherSubject.belongsTo(models.Subject, { foreignKey: 'subjectId', as: 'subject' });
  };

  return TeacherSubject;
};

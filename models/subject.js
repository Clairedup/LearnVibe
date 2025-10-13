'use strict';

module.exports = (sequelize, DataTypes) => {
  const Subject = sequelize.define('Subject', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    grade: {
      type: DataTypes.STRING,
      allowNull: true
    },
    type: {
      type: DataTypes.ENUM('core','elective','foundation'),
      allowNull: false,
      defaultValue: 'core'
    }
  }, {
    tableName: 'Subjects'
  });

  Subject.associate = function(models) {
  Subject.belongsToMany(models.User, { through: models.EnrollmentSubject, foreignKey: 'subjectId', otherKey: 'userId', as: 'users' });
  // Avoid creating DB-level foreign key constraints in test sqlite syncs
  // since tests sometimes use placeholder subjectId values.
  Subject.hasMany(models.Content, { foreignKey: 'subjectId', as: 'contents', constraints: false });
    Subject.hasMany(models.TeacherSubject, { foreignKey: 'subjectId', as: 'teacherSubjects' });
  };

  return Subject;
};

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const TutorSubject = sequelize.define('TutorSubject', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    }
  }, {
    tableName: 'tutor_subjects',
    timestamps: true
  });

  return TutorSubject;
};

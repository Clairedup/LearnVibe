'use strict';

module.exports = (sequelize, DataTypes) => {
  const ContentAssignment = sequelize.define('ContentAssignment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    contentId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    subjectId: {
      type: DataTypes.UUID,
      allowNull: true
    },
    grade: {
      type: DataTypes.STRING,
      allowNull: true
    },
    schoolId: {
      type: DataTypes.UUID,
      allowNull: true
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: true
    }
  }, {
    tableName: 'ContentAssignments'
  });

  ContentAssignment.associate = function(models) {
    ContentAssignment.belongsTo(models.Content, { foreignKey: 'contentId' });
    ContentAssignment.belongsTo(models.Subject, { foreignKey: 'subjectId' });
    ContentAssignment.belongsTo(models.School, { foreignKey: 'schoolId' });
    ContentAssignment.belongsTo(models.User, { foreignKey: 'userId' });
  };

  return ContentAssignment;
};

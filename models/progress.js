'use strict';

module.exports = (sequelize, DataTypes) => {
  const Progress = sequelize.define('Progress', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    subjectId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    contentId: {
      type: DataTypes.UUID,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('not-started','in-progress','completed'),
      defaultValue: 'not-started'
    },
    percent: {
      type: DataTypes.INTEGER,
      allowNull: true
    }
  }, {
    tableName: 'Progress'
  });

  Progress.associate = function(models) {
    Progress.belongsTo(models.User, { foreignKey: 'userId' });
    Progress.belongsTo(models.Subject, { foreignKey: 'subjectId' });
    Progress.belongsTo(models.Content, { foreignKey: 'contentId' });
  };

  return Progress;
};

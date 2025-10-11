'use strict';

module.exports = (sequelize, DataTypes) => {
  const Content = sequelize.define('Content', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    contentType: {
      type: DataTypes.STRING,
      allowNull: false
    },
    link: {
      type: DataTypes.STRING,
      allowNull: true
    },
    fileHash: {
      type: DataTypes.STRING,
      allowNull: true
    },
    fingerprint: {
      type: DataTypes.STRING,
      allowNull: true
    },
    embedding: {
      type: DataTypes.JSON,
      allowNull: true
    },
    difficulty: {
      type: DataTypes.STRING,
      allowNull: true
    },
    tags: {
      type: DataTypes.JSON,
      allowNull: true
    },
    detectedSubject: {
      type: DataTypes.STRING,
      allowNull: true
    },
    detectedSubjectConfidence: {
      type: DataTypes.FLOAT,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('pending','approved','rejected'),
      allowNull: false,
      defaultValue: 'pending'
    },
    flagged: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    subjectId: {
      type: DataTypes.UUID,
      allowNull: false
    }
  }, {
    tableName: 'Contents'
  });

  Content.associate = function(models) {
    Content.belongsTo(models.Subject, { foreignKey: 'subjectId', as: 'subject' });
  };

  return Content;
};

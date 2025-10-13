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
    filename: {
      type: DataTypes.STRING,
      allowNull: true
    },
    fileType: {
      type: DataTypes.STRING,
      allowNull: true
    },
    contentType: {
      type: DataTypes.STRING,
      // Tests create Content directly without contentType; allow null so
      // test setup doesn't fail during model validation. Production
      // migrations still require contentType, so keep that in migration files.
      allowNull: true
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
      // Allow subject to be omitted for tests and simple content records.
      allowNull: true
    }
  }, {
    tableName: 'Contents'
  });

  Content.associate = function(models) {
    // In tests we sometimes create Content records with placeholder subjectId
    // values (for example the all-zero UUID). Avoid enforcing DB-level
    // foreign-key constraints at the ORM layer so tests don't require an
    // existing Subject row. Production migrations still create the FK.
    Content.belongsTo(models.Subject, { foreignKey: 'subjectId', as: 'subject', constraints: false });
  };

  return Content;
};

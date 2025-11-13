const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ResourceSubject = sequelize.define('ResourceSubject', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    }
  }, {
    tableName: 'resource_subjects',
    timestamps: true
  });

  return ResourceSubject;
};

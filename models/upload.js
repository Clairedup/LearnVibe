"use strict";
module.exports = (sequelize, DataTypes) => {
  const Upload = sequelize.define('Upload', {
    uploadId: DataTypes.STRING,
    key: { type: DataTypes.STRING, allowNull: false, unique: true },
    contentId: { type: DataTypes.UUID, allowNull: true },
    userId: DataTypes.STRING,
    filename: DataTypes.STRING,
    contentType: DataTypes.STRING,
    totalSize: DataTypes.BIGINT,
    status: { type: DataTypes.STRING, defaultValue: 'pending' },
    parts: DataTypes.JSON
  }, {});
  Upload.associate = function(models){
    // optional association to User or Content if needed
  };
  return Upload;
};

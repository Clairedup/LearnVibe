const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const isPostgres = sequelize.getDialect && sequelize.getDialect() === 'postgres';
  const UUID_DEFAULT = isPostgres ? sequelize.literal('gen_random_uuid()') : DataTypes.UUIDV4;
  const Grade = sequelize.define('Grade', {
    id: {
      type: DataTypes.UUID,
      defaultValue: UUID_DEFAULT,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    }
  }, {
    tableName: 'grades',
    timestamps: true
  });

  return Grade;
};

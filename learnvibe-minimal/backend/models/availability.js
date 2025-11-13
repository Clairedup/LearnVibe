const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const isPostgres = sequelize.getDialect && sequelize.getDialect() === 'postgres';
  const UUID_DEFAULT = isPostgres ? sequelize.literal('gen_random_uuid()') : DataTypes.UUIDV4;
  const Availability = sequelize.define('Availability', {
    id: {
      type: DataTypes.UUID,
      defaultValue: UUID_DEFAULT,
      primaryKey: true
    },
    tutor_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    start_time: {
      type: DataTypes.TIME,
      allowNull: false
    },
    end_time: {
      type: DataTypes.TIME,
      allowNull: false
    },
    is_booked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    }
  }, {
    tableName: 'availabilities',
    timestamps: true
  });

  return Availability;
};

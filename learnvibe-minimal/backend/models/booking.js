const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const isPostgres = sequelize.getDialect && sequelize.getDialect() === 'postgres';
  const UUID_DEFAULT = isPostgres ? sequelize.literal('gen_random_uuid()') : DataTypes.UUIDV4;
  const STATUS_FIELD = isPostgres ? DataTypes.ENUM('pending','confirmed','completed','cancelled') : DataTypes.STRING;
  const STATUS_VALIDATION = isPostgres ? {} : { validate: { isIn: [['pending','confirmed','completed','cancelled']] } };

  const Booking = sequelize.define('Booking', {
    id: {
      type: DataTypes.UUID,
      defaultValue: UUID_DEFAULT,
      primaryKey: true
    },
    tutor_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    student_id: {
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
      status: Object.assign({ type: STATUS_FIELD, allowNull: false, defaultValue: 'confirmed' }, STATUS_VALIDATION),
    payment_status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'unpaid'
    },
    availability_id: {
      type: DataTypes.UUID,
      allowNull: true
    }
  }, {
    tableName: 'bookings',
    timestamps: true
  });

  return Booking;
};

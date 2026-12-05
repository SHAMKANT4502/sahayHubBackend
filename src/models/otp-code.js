const { DataTypes, Model } = require('sequelize');

module.exports = (sequelize) => {
  class OtpCode extends Model {}

  OtpCode.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      phone: { type: DataTypes.STRING(20), allowNull: false },
      codeHash: { type: DataTypes.STRING(64), allowNull: false },
      attempts: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
      expiresAt: { type: DataTypes.DATE, allowNull: false },
      consumedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
      sequelize,
      modelName: 'OtpCode',
      tableName: 'otp_codes',
      updatedAt: false, // this table has no updated_at column
    }
  );

  return OtpCode;
};
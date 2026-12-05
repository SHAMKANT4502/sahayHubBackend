const { DataTypes, Model } = require('sequelize');

module.exports = (sequelize) => {
  class Organization extends Model {
    static associate(models) {
      Organization.belongsTo(models.User, { foreignKey: 'ownerId', as: 'owner' });
    }
  }

  Organization.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      name: { type: DataTypes.STRING(150), allowNull: false },
      type: {
        type: DataTypes.ENUM('NGO', 'TRUST', 'HOUSING_SOCIETY', 'RESTAURANT', 'OTHER'),
        allowNull: false,
        defaultValue: 'NGO',
      },
      verified: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      address: { type: DataTypes.STRING(255), allowNull: true },
      lat: { type: DataTypes.DECIMAL(9, 6), allowNull: true },
      lng: { type: DataTypes.DECIMAL(9, 6), allowNull: true },
      ownerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    },
    {
      sequelize,
      modelName: 'Organization',
      tableName: 'organizations',
      paranoid: true,
    }
  );

  return Organization;
};
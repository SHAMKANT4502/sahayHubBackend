const { Sequelize } = require('sequelize');
const config = require('../config/database');
const OtpCode = require('./otp-code')(sequelize);

const env = process.env.NODE_ENV || 'development';
const { database, username, password, ...options } = config[env];

const sequelize = new Sequelize(database, username, password, options);

const User = require('./user')(sequelize);
const Organization = require('./organization')(sequelize);

const models = { User, Organization, OtpCode };

Object.values(models).forEach((model) => {
  if (typeof model.associate === 'function') model.associate(models);
});

module.exports = { sequelize, Sequelize, ...models };
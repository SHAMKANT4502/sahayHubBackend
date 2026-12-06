const { Sequelize } = require('sequelize');
const config = require('../config/database');

const env = process.env.NODE_ENV || 'development';
const { database, username, password, ...options } = config[env];

// 1. Create the connection FIRST
const sequelize = new Sequelize(database, username, password, options);

// 2. THEN load every model, passing the connection in
const User = require('./user')(sequelize);
const Organization = require('./organization')(sequelize);
const OtpCode = require('./otp-code')(sequelize);

const models = { User, Organization, OtpCode };

// 3. Link the relationships
Object.values(models).forEach((model) => {
  if (typeof model.associate === 'function') model.associate(models);
});

module.exports = { sequelize, Sequelize, ...models };
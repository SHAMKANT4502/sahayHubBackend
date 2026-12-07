// 1. Imports
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { sequelize } = require('./models');
const { notFound, errorHandler } = require('./common/middleware/errorHandler');

// 2. Create the app FIRST
const app = express();

// 3. Global middleware
app.use(cors());
app.use(helmet());
app.use(express.json());

// 4. Routes
app.get('/health', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.json({ status: 'ok', service: 'sahayhub-api', db: 'up' });
  } catch (err) {
    console.error('Health check: database unreachable:', err.message);
    res.status(503).json({ status: 'error', service: 'sahayhub-api', db: 'down' });
  }
});

// Auth routes
app.use('/api/v1/auth', require('./modules/auth/auth.routes'));

// User routes 
app.use('/api/v1/users', require('./modules/users/users.routes'));

// 5. Error handlers LAST
app.use(notFound);
app.use(errorHandler);

module.exports = app;
const { sequelize } = require('../models');

async function homeController(req, res) {
   try {
    await sequelize.authenticate();
    res.json({ status: 'ok', service: 'sahayhub-api', db: 'up' });
  } catch (err) {
    console.error('Health check: database unreachable:', err.message);
    res.status(503).json({ status: 'error', service: 'sahayhub-api', db: 'down' });
  }
}

module.exports = {
    homeController
};
// 1. Imports
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const {homeController} = require('../src/controllers/home-controller');
const authRout = require('./modules/auth/auth.routes');
const userRout = require('./modules/users/users.routes');
const { notFound, errorHandler } = require('./common/middleware/errorHandler');

// 2. Create the app FIRST
const app = express();

// 3. Global middleware
app.use(cors());
app.use(helmet());
app.use(express.json());

// 4. Routes
app.get('/health',homeController);

// Auth routes
app.use('/api/v1/auth', authRout);

// User routes 
app.use('/api/v1/users', userRout);

// 5. Error handlers LAST
app.use(notFound);
app.use(errorHandler);

module.exports = app;
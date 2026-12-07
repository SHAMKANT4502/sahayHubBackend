const express = require('express');
const authenticate = require('../../common/middleware/authenticate');
const asyncHandler = require('../../common/utils/asyncHandler');
const controller = require('./users.controller');

const router = express.Router();

router.get('/me', authenticate, asyncHandler(controller.getMe));

module.exports = router;
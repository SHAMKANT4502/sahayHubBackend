const express = require('express');
const authenticate = require('../../common/middleware/authenticate');
const validate = require('../../common/middleware/validate');
const asyncHandler = require('../../common/utils/asyncHandler');
const controller = require('./users.controller');
const { updateProfileSchema } = require('./users.schema');

const router = express.Router();

router.get('/me', authenticate, asyncHandler(controller.getMe));
router.patch('/me', authenticate, validate(updateProfileSchema), asyncHandler(controller.updateMe));

module.exports = router;
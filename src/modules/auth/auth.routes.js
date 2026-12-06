const express = require('express');
const rateLimit = require('express-rate-limit');
const validate = require('../../common/middleware/validate');
const asyncHandler = require('../../common/utils/asyncHandler');
const controller = require('./auth.controller');
const { requestOtpSchema } = require('./auth.schema');

const router = express.Router();

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again later.' } },
});

router.post(
  '/request-otp',
  otpLimiter,
  validate(requestOtpSchema),
  asyncHandler(controller.requestOtp)
);

module.exports = router;
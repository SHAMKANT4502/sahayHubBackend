const express = require('express');
const rateLimit = require('express-rate-limit');
const validate = require('../../common/middleware/validate');
const asyncHandler = require('../../common/utils/asyncHandler');
const controller = require('./auth.controller');
const { requestOtpSchema, verifyOtpSchema, refreshSchema } = require('./auth.schema');

const router = express.Router();

const makeLimiter = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    skip: () => process.env.NODE_ENV === 'test', // no rate limits while testing
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again later.' } },
  });

const otpLimiter = makeLimiter(10);
const credentialLimiter = makeLimiter(30);

router.post('/request-otp', otpLimiter, validate(requestOtpSchema), asyncHandler(controller.requestOtp));
router.post('/verify-otp', credentialLimiter, validate(verifyOtpSchema), asyncHandler(controller.verifyOtp));
router.post('/refresh', credentialLimiter, validate(refreshSchema), asyncHandler(controller.refresh));
router.post('/logout', credentialLimiter, validate(refreshSchema), asyncHandler(controller.logout));

module.exports = router;
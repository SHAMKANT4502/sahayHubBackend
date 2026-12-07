const AppError = require('../errors/AppError');
const { verifyAccessToken } = require('../../modules/auth/token.service');
const { User } = require('../../models');

module.exports = async function authenticate(req, res, next) {
  try {
    const [scheme, token] = (req.get('authorization') || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new AppError(401, 'UNAUTHENTICATED', 'Login required');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      // A separate code lets the app know it should call /refresh
      if (err.name === 'TokenExpiredError') {
        throw new AppError(401, 'TOKEN_EXPIRED', 'Access token expired');
      }
      throw new AppError(401, 'UNAUTHENTICATED', 'Invalid token');
    }

    // Check the database every time, so a deleted or disabled user is locked out at once
    const user = await User.findByPk(payload.sub);
    if (!user || !user.isActive) {
      throw new AppError(401, 'UNAUTHENTICATED', 'Login required');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
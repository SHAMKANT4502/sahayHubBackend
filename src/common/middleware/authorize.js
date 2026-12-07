const AppError = require('../errors/AppError');

// Usage: authorize('ADMIN') or authorize('NGO', 'ADMIN')
module.exports = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to do this'));
  }
  next();
};
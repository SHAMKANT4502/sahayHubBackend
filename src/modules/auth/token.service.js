const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { RefreshToken, User } = require('../../models');
const AppError = require('../../common/errors/AppError');
const {StatusCodes} = require('http-status-codes');
const config = require('../../config/auth');

const DAY_MS = 24 * 60 * 60 * 1000;

// Keyed hash: a copied database alone can't be used to forge refresh tokens
const hashToken = (token) =>
  crypto.createHmac('sha256', config.jwtRefreshSecret).update(token).digest('hex');

function signAccessToken(user) {
  return jwt.sign({ role: user.role }, config.jwtAccessSecret, {
    subject: String(user.id),
    expiresIn: config.accessTokenTtl,
    algorithm: 'HS256',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtAccessSecret, { algorithms: ['HS256'] });
}

async function createSession(user, meta = {}) {
  const accessToken = signAccessToken(user);
  const { exp, iat } = jwt.decode(accessToken);

  const refreshToken = crypto.randomBytes(48).toString('hex');
  await RefreshToken.create({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + config.refreshTokenTtlDays * DAY_MS),
    userAgent: meta.userAgent ? meta.userAgent.slice(0, 255) : null,
    ip: meta.ip || null,
  });

  return { accessToken, refreshToken, tokenType: 'Bearer', expiresInSeconds: exp - iat };
}

const invalidSession = () =>
  new AppError(
      StatusCodes.UNAUTHORIZED, //401
     'INVALID_REFRESH_TOKEN', 'Session expired. Please log in again.');

async function rotateRefreshToken(rawToken, meta) {
  const record = await RefreshToken.findOne({ where: { tokenHash: hashToken(rawToken) } });
  if (!record) throw invalidSession();

  if (record.revokedAt) {
    // A used token came back: assume it was copied. End every session of this user.
    await RefreshToken.update(
      { revokedAt: new Date() },
      { where: { userId: record.userId, revokedAt: null } }
    );
    throw new AppError(
        StatusCodes.UNAUTHORIZED,  //401
       'REFRESH_TOKEN_REUSED', 'Session is no longer valid. Please log in again.');
  }

  if (record.expiresAt < new Date()) throw invalidSession();

  const user = await User.findByPk(record.userId); // soft-deleted users are not found
  if (!user || !user.isActive) throw invalidSession();

  // Cancel the old token. Only one request can win this update.
  const [changed] = await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { id: record.id, revokedAt: null } }
  );
  if (changed === 0) throw invalidSession();

  return createSession(user, meta);
}

async function revokeRefreshToken(rawToken) {
  await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { tokenHash: hashToken(rawToken), revokedAt: null } }
  );
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  createSession,
  rotateRefreshToken,
  revokeRefreshToken,
};
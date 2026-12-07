const { toPublicUser } = require('./user.presenter');

async function getMe(req, res) {
  res.json({ user: toPublicUser(req.user) });
}

module.exports = { getMe };
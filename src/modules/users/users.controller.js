const { toPublicUser } = require('./user.presenter');
const usersService = require('./users.service');

async function getMe(req, res) {
  res.json({ user: toPublicUser(req.user) });
}

async function updateMe(req, res) {
  const user = await usersService.updateProfile(req.user, req.body);
  res.json({ user: toPublicUser(user) });
}

module.exports = { getMe, updateMe };
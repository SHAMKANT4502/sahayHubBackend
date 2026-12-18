function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    role: user.role,
    profileComplete: Boolean(user.profileCompletedAt),
  };
}

module.exports = { toPublicUser };
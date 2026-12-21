async function updateProfile(user, { name }) {
  await user.update({
    name,
    // set once, and never reset by later name changes
    profileCompletedAt: user.profileCompletedAt || new Date(),
  });
  return user;
}

module.exports = { updateProfile };
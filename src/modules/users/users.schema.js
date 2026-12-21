const { z } = require('zod');

const name = z
  .string()
  .trim()
  .min(2, 'Name must be at least 2 characters')
  .max(60, 'Name must be at most 60 characters')
  .regex(
    /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u,
    'Name can contain letters, spaces, dots, hyphens and apostrophes only'
  )
  .transform((value) => value.replace(/ {2,}/g, ' ')); // "Asha    Patel" becomes "Asha Patel"

// strictObject: unknown fields such as "role" or "phone" are rejected, not ignored
const updateProfileSchema = z.strictObject({ name });

module.exports = { updateProfileSchema };
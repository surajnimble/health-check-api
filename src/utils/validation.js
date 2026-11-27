import { z } from 'zod'

const requiredString = (label) =>
  z.string({
    required_error: `${label} is required`,
    invalid_type_error: `${label} must be a string`,
  })

const emailField = requiredString('Email')
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .max(254, 'Email is too long')
  .email('Please provide a valid email address')

export const registerSchema = z.object({
  name: requiredString('Name')
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must be at most 50 characters'),
  email: emailField,
  password: requiredString('Password')
    .min(8, 'Password must be at least 8 characters')
    .max(64, 'Password must be at most 64 characters')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
})

export const loginSchema = z.object({
  email: emailField,
  password: requiredString('Password').min(1, 'Password is required').max(64),
})

// Parses JSON body + validates. Returns { data } or { error: Response }
export async function validateBody(c, schema) {
  let body
  try {
    body = await c.req.json()
  } catch {
    return {
      error: c.json(
        { success: false, message: 'Request body must be valid JSON', errors: [] },
        400
      ),
    }
  }

  const result = schema.safeParse(body)
  if (!result.success) {
    const errors = result.error.issues.map((i) => ({
      field: i.path.join('.') || 'body',
      message: i.message,
    }))
    return {
      error: c.json({ success: false, message: 'Validation failed', errors }, 422),
    }
  }
  return { data: result.data }
}

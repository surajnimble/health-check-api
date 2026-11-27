import { Hono } from 'hono'
import { sign } from 'hono/jwt'
import { hashPassword, verifyPassword, DUMMY_HASH } from '../utils/password.js'
import { registerSchema, loginSchema, validateBody } from '../utils/validation.js'
import { requireAuth } from '../middleware/auth.js'

const auth = new Hono()

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  createdAt: u.created_at,
})

async function issueToken(user, secret) {
  const now = Math.floor(Date.now() / 1000)
  return sign(
    { sub: user.id, email: user.email, iat: now, exp: now + TOKEN_TTL_SECONDS },
    secret,
    'HS256'
  )
}

const secretMissing = (c) => {
  if (!c.env.JWT_SECRET || c.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET missing or shorter than 32 chars')
    return c.json({ success: false, message: 'Server misconfigured' }, 500)
  }
  return null
}

// POST /api/auth/register
auth.post('/register', async (c) => {
  const misconfigured = secretMissing(c)
  if (misconfigured) return misconfigured

  const { data, error } = await validateBody(c, registerSchema)
  if (error) return error

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(data.email)
    .first()
  if (existing) {
    return c.json(
      {
        success: false,
        message: 'Email already registered',
        errors: [{ field: 'email', message: 'This email is already in use' }],
      },
      409
    )
  }

  const user = {
    id: crypto.randomUUID(),
    name: data.name,
    email: data.email,
    created_at: new Date().toISOString(),
  }
  const passwordHash = await hashPassword(data.password)

  try {
    await c.env.DB.prepare(
      'INSERT INTO users (id, name, email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(user.id, user.name, user.email, passwordHash, user.created_at, user.created_at)
      .run()
  } catch (err) {
    if (String(err?.message).includes('UNIQUE')) {
      return c.json(
        {
          success: false,
          message: 'Email already registered',
          errors: [{ field: 'email', message: 'This email is already in use' }],
        },
        409
      )
    }
    throw err
  }

  const token = await issueToken(user, c.env.JWT_SECRET)
  return c.json(
    {
      success: true,
      message: 'Registration successful',
      data: { user: publicUser(user), token },
    },
    201
  )
})

// POST /api/auth/login
auth.post('/login', async (c) => {
  const misconfigured = secretMissing(c)
  if (misconfigured) return misconfigured

  const { data, error } = await validateBody(c, loginSchema)
  if (error) return error

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?')
    .bind(data.email)
    .first()

  const ok = await verifyPassword(data.password, user ? user.password_hash : DUMMY_HASH)
  if (!user || !ok) {
    return c.json({ success: false, message: 'Invalid email or password' }, 401)
  }

  const token = await issueToken(user, c.env.JWT_SECRET)
  return c.json({
    success: true,
    message: 'Login successful',
    data: { user: publicUser(user), token },
  })
})

// GET /api/auth/me  (protected)
auth.get('/me', requireAuth, async (c) => {
  const user = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
    .bind(c.get('userId'))
    .first()
  if (!user) {
    return c.json({ success: false, message: 'User not found' }, 404)
  }
  return c.json({ success: true, data: { user: publicUser(user) } })
})

export default auth

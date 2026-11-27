import { verify } from 'hono/jwt'

export const requireAuth = async (c, next) => {
  const secret = c.env.JWT_SECRET
  if (!secret) {
    console.error('JWT_SECRET is not configured')
    return c.json({ success: false, message: 'Server misconfigured' }, 500)
  }

  const header = c.req.header('Authorization') || ''
  const [scheme, token] = header.split(' ')
  if (scheme !== 'Bearer' || !token) {
    return c.json(
      { success: false, message: 'Missing or invalid Authorization header' },
      401
    )
  }

  try {
    const payload = await verify(token, secret, 'HS256')
    c.set('userId', payload.sub)
    await next()
  } catch {
    return c.json({ success: false, message: 'Invalid or expired token' }, 401)
  }
}

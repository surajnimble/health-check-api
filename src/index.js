import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import auth from './routes/auth.js'

const app = new Hono()

app.use('*', secureHeaders())
app.use(
  '*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  })
)

app.get('/', (c) =>
  c.json({ message: 'API chal rahi hai. Health check ke liye /health kholo.' })
)

app.get('/health', (c) =>
  c.json({ status: 'ok', timestamp: new Date().toISOString() })
)

app.route('/api/auth', auth)

app.notFound((c) => c.json({ success: false, message: 'Route not found' }, 404))

app.onError((err, c) => {
  console.error('Unhandled error:', err)
  return c.json({ success: false, message: 'Internal server error' }, 500)
})

export default app

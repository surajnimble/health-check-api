import { Hono } from 'hono'

const app = new Hono()

app.get('/', (c) =>
  c.json({ message: 'API chal rahi hai. Health check ke liye /health kholo.' })
)

app.get('/health', (c) =>
  c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  })
)

app.notFound((c) => c.json({ error: 'Not Found' }, 404))

export default app


import express from 'express'

const app = express()
const PORT = 3001

app.use(express.json())

// Backend health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'WebPulse Network Engine',
    timestamp: Date.now(),
  })
})

// Network latency probe
app.get('/api/probe', (req, res) => {
  res.set('Cache-Control', 'no-store')

  res.json({
    success: true,
    timestamp: Date.now(),
  })
})

// Download speed test
app.get('/api/download-test', (req, res) => {
  const size = Math.min(
    Math.max(Number(req.query.size) || 1024, 1024),
    5 * 1024 * 1024
  )

  const data = Buffer.alloc(size, 'W')

  res.set({
    'Content-Type': 'application/octet-stream',
    'Content-Length': size,
    'Cache-Control': 'no-store',
  })

  res.send(data)
})

app.listen(PORT, () => {
  console.log(`WebPulse backend running at http://localhost:${PORT}`)
})

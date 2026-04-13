import dotenv from 'dotenv'
dotenv.config()

import express from 'express'
import cors from 'cors'
import roadmapRouter from './routes/roadmap'

const app = express()
app.use(cors())
app.use(express.json())

app.use('/api/roadmap', roadmapRouter)

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`)
})
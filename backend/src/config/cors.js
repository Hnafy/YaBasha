import cors from 'cors'
import { env } from './env.js'

const allowedOrigins = env.corsOrigins

export const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true)
    if (allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error(`CORS blocked for origin: ${origin}`))
  },
  credentials: true,
}

export const corsMiddleware = cors(corsOptions)

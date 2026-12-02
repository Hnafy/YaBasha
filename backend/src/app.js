import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import { env } from './config/env.js'
import { corsMiddleware } from './config/cors.js'
import { attachUser } from './middlewares/auth.js'
import { errorHandler, notFound } from './middlewares/errorHandler.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { usersRouter } from './modules/users/users.routes.js'
import { productsRouter } from './modules/products/products.routes.js'
import { batchesRouter } from './modules/batches/batches.routes.js'
import { settingsRouter } from './modules/settings/settings.routes.js'
import { auditRouter } from './modules/audit/audit.routes.js'
import { reportsRouter } from './modules/reports/reports.routes.js'
import { scanRouter } from './modules/scan/scan.routes.js'
import { cardRouter } from './modules/card/card.routes.js'
import { rewardsRouter } from './modules/rewards/rewards.routes.js'

export const app = express()

app.set('trust proxy', 1)
app.use(helmet())
app.use(corsMiddleware)
app.options('*', corsMiddleware)
app.use(express.json())
app.use(cookieParser())
if (env.nodeEnv !== 'test') app.use(morgan('dev'))
app.use(attachUser)

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', env: env.nodeEnv } })
})

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50, standardHeaders: true, legacyHeaders: false })
app.use('/api/auth/login', authLimiter)
app.use('/api/auth', authRouter)
app.use('/api/users', usersRouter)
app.use('/api/products', productsRouter)
app.use('/api/batches', batchesRouter)
app.use('/api/settings', settingsRouter)
app.use('/api/audit', auditRouter)
app.use('/api/reports', reportsRouter)
app.use('/api/scan', scanRouter)
app.use('/api/card', cardRouter)
app.use('/api/rewards', rewardsRouter)
app.get('/api/health', (req,res)=>{
  res.send("app running")
})

app.use(notFound)
app.use(errorHandler)

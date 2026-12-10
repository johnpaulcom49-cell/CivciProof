import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import { config } from './config/environment.js'
import { checkDatabase } from './config/database.js'
import { asyncHandler } from './utils/asyncHandler.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'
import authRoutes from './routes/auth.routes.js'
import userRoutes from './routes/user.routes.js'
import projectRoutes from './routes/project.routes.js'
import contributionRoutes from './routes/contribution.routes.js'
import verificationRoutes from './routes/verification.routes.js'
import disputeRoutes from './routes/dispute.routes.js'
import transactionRoutes from './routes/transaction.routes.js'
import notificationRoutes from './routes/notification.routes.js'
import uploadRoutes from './routes/upload.routes.js'
import * as userController from './controllers/user.controller.js'
import { authenticate } from './middleware/authenticate.js'

export function allowedOrigins() {
  return [config.frontendUrl, ...config.extraOrigins]
}

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true)
        if (allowedOrigins().includes(origin)) return callback(null, true)
        // Allow *.github.io and *.vercel.app preview origins in production
        // only when explicitly opted in via CORS_ORIGINS; otherwise reject.
        return callback(null, false)
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  )
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  const globalLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests', code: 'RATE_LIMITED' },
  })
  app.use('/api', globalLimiter)

  app.get(
    '/api/health',
    asyncHandler(async (req, res) => {
      let database = 'down'
      try {
        await checkDatabase()
        database = 'up'
      } catch {
        // database stays 'down'
      }
      const ok = database === 'up'
      res.status(ok ? 200 : 503).json({
        success: ok,
        data: {
          status: ok ? 'ok' : 'degraded',
          database,
          chainId: config.chain.chainId,
          contractConfigured: Boolean(config.chain.escrowAddress),
          timestamp: new Date().toISOString(),
        },
      })
    }),
  )

  app.use('/api/auth', authRoutes)
  app.use('/api/users', userRoutes)
  app.use('/api/projects', projectRoutes)
  app.use('/api/contributions', contributionRoutes)
  app.use('/api/verifications', verificationRoutes)
  app.use('/api/disputes', disputeRoutes)
  app.use('/api/transactions', transactionRoutes)
  app.use('/api/notifications', notificationRoutes)
  app.use('/api/uploads', uploadRoutes)
  app.get('/api/dashboard/overview', authenticate, userController.overview)

  app.use(notFound)
  app.use(errorHandler)
  return app
}

export default createApp

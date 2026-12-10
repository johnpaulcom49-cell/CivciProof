import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import * as authController from '../controllers/auth.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import { nonceQuerySchema, authVerifySchema } from '../validators/auth.validator.js'

const router = Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts; try again later', code: 'RATE_LIMITED' },
})

router.get('/nonce', authLimiter, validate(nonceQuerySchema), authController.requestNonce)
router.post('/verify', authLimiter, validate(authVerifySchema), authController.verifyAuth)
router.post('/logout', authController.logout)
router.get('/me', authenticate, authController.me)

export default router

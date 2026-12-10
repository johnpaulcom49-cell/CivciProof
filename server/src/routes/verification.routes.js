import { Router } from 'express'
import * as verificationController from '../controllers/verification.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import { recordVerificationSchema } from '../validators/verification.validator.js'

const router = Router()

router.get('/pending', authenticate, verificationController.getPending)
router.get('/my-verifications', authenticate, verificationController.getMine)
router.post(
  '/record',
  authenticate,
  validate(recordVerificationSchema),
  verificationController.recordFlat,
)

export default router

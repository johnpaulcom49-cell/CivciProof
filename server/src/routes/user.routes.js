import { Router } from 'express'
import * as userController from '../controllers/user.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import { updateProfileSchema } from '../validators/auth.validator.js'

const router = Router()

router.get('/me', authenticate, userController.getMe)
router.patch('/me', authenticate, validate(updateProfileSchema), userController.updateMe)
router.get('/me/activity', authenticate, userController.myActivity)
router.get('/:walletAddress', userController.getByWallet)

export default router

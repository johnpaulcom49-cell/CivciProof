import { Router } from 'express'
import * as notificationController from '../controllers/notification.controller.js'
import { authenticate } from '../middleware/authenticate.js'

const router = Router()

router.get('/', authenticate, notificationController.list)
router.patch('/read-all', authenticate, notificationController.markAllRead)
router.patch('/:id/read', authenticate, notificationController.markRead)

export default router

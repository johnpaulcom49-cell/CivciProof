import { Router } from 'express'
import * as transactionController from '../controllers/transaction.controller.js'
import { authenticate } from '../middleware/authenticate.js'

const router = Router()

router.get('/', authenticate, transactionController.list)
router.get('/:hash', authenticate, transactionController.getByHash)

export default router

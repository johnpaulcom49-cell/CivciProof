import { Router } from 'express'
import * as disputeController from '../controllers/dispute.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import { resolveDisputeSchema } from '../validators/verification.validator.js'

const router = Router()

router.get('/', authenticate, disputeController.list)
router.get('/my-disputes', authenticate, disputeController.mine)
router.get('/:id', authenticate, disputeController.getOne)
router.patch(
  '/:id',
  authenticate,
  validate(resolveDisputeSchema),
  disputeController.resolve,
)

export default router

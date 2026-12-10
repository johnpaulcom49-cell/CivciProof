import { Router } from 'express'
import * as contributionController from '../controllers/contribution.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import { verifyContributionSchema } from '../validators/contribution.validator.js'

const router = Router()

router.post('/verify', authenticate, validate(verifyContributionSchema), contributionController.verify)
router.get('/my-contributions', authenticate, contributionController.myContributions)
router.get('/project/:projectId', contributionController.forProject)

export default router

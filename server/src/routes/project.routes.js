import { Router } from 'express'
import * as projectController from '../controllers/project.controller.js'
import * as verificationController from '../controllers/verification.controller.js'
import * as disputeController from '../controllers/dispute.controller.js'
import * as uploadController from '../controllers/upload.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import { uploadFile } from '../middleware/upload.js'
import {
  createProjectSchema,
  updateProjectSchema,
  listProjectsQuerySchema,
} from '../validators/project.validator.js'
import {
  addVerifierSchema,
  submitEvidenceSchema,
  recordVerificationSchema,
  createDisputeSchema,
} from '../validators/verification.validator.js'

const router = Router()

router.get('/', validate(listProjectsQuerySchema), projectController.list)
router.post('/', authenticate, validate(createProjectSchema), projectController.create)
router.get('/featured', projectController.featured)
router.get('/my-projects', authenticate, projectController.myProjects)

router.get('/:id', projectController.getOne)
router.patch(
  '/:id',
  authenticate,
  validate(updateProjectSchema),
  projectController.update,
)
router.delete('/:id', authenticate, projectController.remove)
router.get('/:id/activity', projectController.activity)
router.get('/:id/contributions', projectController.projectContributions)

router.get('/:id/verifiers', verificationController.getVerifiers)
router.post(
  '/:id/verifiers',
  authenticate,
  validate(addVerifierSchema),
  verificationController.addVerifierHandler,
)
router.post(
  '/:id/evidence',
  authenticate,
  validate(submitEvidenceSchema),
  verificationController.postEvidence,
)
router.post(
  '/:id/verifications',
  authenticate,
  validate(recordVerificationSchema),
  verificationController.postVerification,
)
router.get('/:id/verifications', verificationController.getProjectVerifications)
router.get('/:id/verification-status', verificationController.getStatus)

router.post(
  '/:id/disputes',
  authenticate,
  validate(createDisputeSchema),
  disputeController.create,
)

router.post(
  '/:id/images',
  authenticate,
  uploadFile.single('file'),
  uploadController.uploadProjectImage,
)
router.delete(
  '/:id/images/:imageId',
  authenticate,
  uploadController.deleteProjectImage,
)

export default router

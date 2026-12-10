import { Router } from 'express'
import * as uploadController from '../controllers/upload.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { uploadFile } from '../middleware/upload.js'

const router = Router()

router.post('/', authenticate, uploadFile.single('file'), uploadController.uploadGeneric)

export default router

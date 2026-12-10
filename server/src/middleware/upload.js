import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'

const MAX_BYTES = 10 * 1024 * 1024
const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
])

export const uploadFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      cb(
        new ApiError(
          400,
          `Unsupported file type: ${file.mimetype}`,
          'UNSUPPORTED_FILE_TYPE',
        ),
      )
      return
    }
    cb(null, true)
  },
})

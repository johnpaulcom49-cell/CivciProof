import { ApiError } from '../utils/ApiError.js'
import { config } from '../config/environment.js'

export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  })
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  if (error instanceof ApiError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code,
    })
  }

  // Zod validation errors are normalised by the validate middleware;
  // anything reaching here with .issues is still reported as 400.
  if (error && Array.isArray(error.issues)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      code: 'VALIDATION_ERROR',
      errors: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  // Prisma known request errors
  if (error && error.code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists',
      code: 'UNIQUE_CONSTRAINT',
    })
  }
  if (error && error.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Record not found',
      code: 'NOT_FOUND',
    })
  }

  console.error(error)
  return res.status(500).json({
    success: false,
    message: config.isProduction
      ? 'Internal server error'
      : error?.message || 'Internal server error',
    code: 'INTERNAL_ERROR',
  })
}

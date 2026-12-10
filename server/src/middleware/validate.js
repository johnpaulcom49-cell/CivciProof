import { ApiError } from '../utils/ApiError.js'

export function validate(schema) {
  return function validateMiddleware(req, res, next) {
    const result = schema.safeParse({
      body: req.body ?? {},
      query: req.query ?? {},
      params: req.params ?? {},
    })
    if (!result.success) {
      const first = result.error.issues[0]
      return next(
        new ApiError(
          400,
          first
            ? `${first.path.join('.')}: ${first.message}`
            : 'Validation failed',
          'VALIDATION_ERROR',
        ),
      )
    }
    req.validated = result.data
    if (result.data.body !== undefined) req.body = result.data.body
    if (result.data.query !== undefined) {
      // Keep a parsed copy; req.query is read-only in Express 5 style setups.
      req.validatedQuery = result.data.query
    }
    if (result.data.params !== undefined) req.validatedParams = result.data.params
    return next()
  }
}

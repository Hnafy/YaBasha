import { ApiError } from '../utils/ApiError.js'

export function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`))
}

export function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  const statusCode = err instanceof ApiError ? err.statusCode : err.statusCode || 500
  const message = err.message || 'Internal server error'
  const payload = { success: false, message }
  if (err.errors) payload.errors = err.errors
  if (process.env.NODE_ENV !== 'production' && !(err instanceof ApiError)) {
    payload.stack = err.stack
  }
  if (statusCode >= 500) console.error(err)
  res.status(statusCode).json(payload)
}

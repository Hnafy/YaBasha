import { ApiError } from '../utils/ApiError.js'
import { verifyAccessToken } from '../utils/tokens.js'
import { User } from '../models/User.js'
import { env } from '../config/env.js'

export async function attachUser(req, res, next) {
  try {
    const bearer = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : null
    const token = req.cookies?.[env.cookieName] || bearer
    if (!token) return next()
    const payload = verifyAccessToken(token)
    const user = await User.findById(payload.sub).select('-passwordHash')
    if (user && user.active) req.user = user
    return next()
  } catch {
    return next()
  }
}

export function requireAuth(req, res, next) {
  if (!req.user) return next(new ApiError(401, 'Authentication required'))
  return next()
}

export function requireRole(...roles) {
  return function roleGuard(req, res, next) {
    if (!req.user) return next(new ApiError(401, 'Authentication required'))
    if (!roles.includes(req.user.role)) return next(new ApiError(403, 'Forbidden'))
    return next()
  }
}

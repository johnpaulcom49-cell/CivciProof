import jwt from 'jsonwebtoken'
import { prisma } from '../config/database.js'
import { config } from '../config/environment.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const SESSION_COOKIE = 'civicproof_session'

export function signSession(userId) {
  return jwt.sign({ sub: userId }, config.sessionSecret, {
    expiresIn: `${config.sessionExpiresDays}d`,
  })
}

export function setSessionCookie(res, userId) {
  res.cookie(SESSION_COOKIE, signSession(userId), {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.cookieSameSite,
    path: '/',
    maxAge: config.sessionExpiresDays * 24 * 60 * 60 * 1000,
  })
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.cookieSameSite,
    path: '/',
  })
}

export const authenticate = asyncHandler(async (req, res, next) => {
  const token =
    req.cookies?.[SESSION_COOKIE] ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice('Bearer '.length)
      : null)
  if (!token) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHENTICATED')
  }
  let payload
  try {
    payload = jwt.verify(token, config.sessionSecret)
  } catch {
    throw new ApiError(401, 'Invalid or expired session', 'INVALID_SESSION')
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } })
  if (!user) {
    throw new ApiError(401, 'Session user no longer exists', 'INVALID_SESSION')
  }
  req.user = user
  return next()
})

/** Optional auth: attaches req.user when a valid session exists, never errors. */
export const authenticateOptional = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.[SESSION_COOKIE]
  if (!token) return next()
  try {
    const payload = jwt.verify(token, config.sessionSecret)
    const user = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (user) req.user = user
  } catch {
    // Ignore invalid optional sessions.
  }
  return next()
})

import { asyncHandler } from '../utils/asyncHandler.js'
import { createAuthNonce, verifyWalletSignature } from '../services/auth.service.js'
import { serializeUser } from '../services/user.service.js'
import { setSessionCookie, clearSessionCookie } from '../middleware/authenticate.js'

export const requestNonce = asyncHandler(async (req, res) => {
  const { nonce, message, expiresAt } = await createAuthNonce(
    req.validatedQuery.wallet,
  )
  res.json({
    success: true,
    data: { nonce, message, walletAddress: req.validatedQuery.wallet, expiresAt },
  })
})

export const verifyAuth = asyncHandler(async (req, res) => {
  const user = await verifyWalletSignature(req.body)
  setSessionCookie(res, user.id)
  res.json({ success: true, data: { user: serializeUser(user) } })
})

export const logout = asyncHandler(async (req, res) => {
  clearSessionCookie(res)
  res.json({ success: true, data: { loggedOut: true } })
})

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: serializeUser(req.user) } })
})

import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { User } from '../../models/User.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { clearAuthCookie, setAuthCookie, signAccessToken } from '../../utils/tokens.js'

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6),
})

export const login = asyncHandler(async (req, res) => {
  const { username, password } = loginSchema.parse(req.body)
  const user = await User.findOne({ username: username.toLowerCase().trim() })
  if (!user || !user.active) throw new ApiError(401, 'اسم المستخدم أو كلمة السر غير صحيحة')
  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) throw new ApiError(401, 'اسم المستخدم أو كلمة السر غير صحيحة')

  user.lastLoginAt = new Date()
  await user.save()

  const token = signAccessToken(user)
  setAuthCookie(res, token)
  res.json({ success: true, data: { user: user.toSafeJSON() } })
})

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user ? req.user.toSafeJSON() : null } })
})

export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res)
  res.json({ success: true, data: { ok: true } })
})

export const changePassword = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, 'Authentication required')
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body)
  const user = await User.findById(req.user._id)
  if (!user) throw new ApiError(404, 'المستخدم غير موجود')
  const ok = await bcrypt.compare(currentPassword, user.passwordHash)
  if (!ok) throw new ApiError(400, 'كلمة السر الحالية غير صحيحة')
  user.passwordHash = await bcrypt.hash(newPassword, 12)
  await user.save()
  res.json({ success: true, data: { ok: true } })
})

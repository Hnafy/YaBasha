import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { User } from '../../models/User.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { logAudit } from '../../utils/audit.js'

const createSchema = z.object({
  name: z.string().min(1),
  username: z.string().min(1),
  password: z.string().min(4),
})

export const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).select('-passwordHash')
  res.json({ success: true, data: { users: users.map((u) => u.toSafeJSON()) } })
})

export const createCashier = asyncHandler(async (req, res) => {
  const data = createSchema.parse(req.body)
  const username = data.username.toLowerCase().trim()
  const exists = await User.findOne({ username })
  if (exists) throw new ApiError(409, 'اسم المستخدم مستخدم بالفعل')
  const passwordHash = await bcrypt.hash(data.password, 12)
  const user = await User.create({ name: data.name.trim(), username, passwordHash, role: 'cashier', active: true })
  await logAudit({ user: req.user?.name, action: 'إضافة كاشير', target: user.name, meta: user.username })
  res.status(201).json({ success: true, data: { user: user.toSafeJSON() } })
})

export const updateUser = asyncHandler(async (req, res) => {
  const schema = z.object({ name: z.string().min(1).optional(), active: z.boolean().optional() })
  const data = schema.parse(req.body)
  const user = await User.findById(req.params.id)
  if (!user) throw new ApiError(404, 'المستخدم غير موجود')
  if (user.role === 'owner' && data.active === false) throw new ApiError(400, 'لا يمكن تعطيل حساب الأونر')
  Object.assign(user, data)
  await user.save()
  await logAudit({ user: req.user?.name, action: 'تعديل مستخدم', target: user.username, meta: Object.entries(data).map(([k,v])=>`${k}:${v}`).join(', ') })
  res.json({ success: true, data: { user: user.toSafeJSON() } })
})

export const toggleUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
  if (!user) throw new ApiError(404, 'المستخدم غير موجود')
  if (user.role === 'owner') throw new ApiError(400, 'لا يمكن تعطيل حساب الأونر')
  user.active = !user.active
  await user.save()
  await logAudit({ user: req.user?.name, action: 'تغيير حالة مستخدم', target: user.username, meta: user.active ? 'تفعيل' : 'تعطيل' })
  res.json({ success: true, data: { user: user.toSafeJSON() } })
})

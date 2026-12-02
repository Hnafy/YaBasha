import { z } from 'zod'
import { Setting } from '../../models/Setting.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { logAudit } from '../../utils/audit.js'

const schema = z.object({
  cafeName: z.string().min(1).optional(),
  maxPendingStamps: z.coerce.number().int().min(1).max(30).optional(),
  greenLimit: z.coerce.number().int().min(0).max(100).optional(),
  yellowLimit: z.coerce.number().int().min(0).max(100).optional(),
})

async function getOrCreate() {
  let doc = await Setting.findOne({ key: 'main' })
  if (!doc) doc = await Setting.create({ key: 'main' })
  return doc
}

export const getSettings = asyncHandler(async (req, res) => {
  const doc = await getOrCreate()
  res.json({ success: true, data: { settings: { cafeName: doc.cafeName, maxPendingStamps: doc.maxPendingStamps, greenLimit: doc.greenLimit, yellowLimit: doc.yellowLimit } } })
})

export const updateSettings = asyncHandler(async (req, res) => {
  const data = schema.parse(req.body)
  const doc = await getOrCreate()
  Object.assign(doc, data)
  await doc.save()
  await logAudit({ user: req.user?.name, action: 'تعديل إعدادات', target: 'settings', meta: Object.keys(data).join(', ') })
  res.json({ success: true, data: { settings: { cafeName: doc.cafeName, maxPendingStamps: doc.maxPendingStamps, greenLimit: doc.greenLimit, yellowLimit: doc.yellowLimit } } })
})

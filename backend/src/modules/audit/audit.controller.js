import { AuditLog } from '../../models/AuditLog.js'
import { asyncHandler } from '../../utils/asyncHandler.js'

export const listAudit = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 100, 500)
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit)
  res.json({ success: true, data: { audit: logs } })
})

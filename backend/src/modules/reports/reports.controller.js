import { asyncHandler } from '../../utils/asyncHandler.js'
import { Batch } from '../../models/Batch.js'
import { Product } from '../../models/Product.js'
import { AuditLog } from '../../models/AuditLog.js'
import { User } from '../../models/User.js'
import { Stamp } from '../../models/Stamp.js'
import { Reward } from '../../models/Reward.js'

export const getSummary = asyncHandler(async (req, res) => {
  const [batches, products, users, audits, rewards, stampAgg, batchScanAgg] = await Promise.all([
    Batch.find(),
    Product.find(),
    User.find({ role: 'cashier' }).select('-passwordHash'),
    AuditLog.find().sort({ createdAt: -1 }).limit(200),
    Reward.find(),
    Stamp.aggregate([
      { $match: { scanAt: { $gte: new Date(Date.now() - 14 * 86400000) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$scanAt', timezone: 'Africa/Cairo' } }, value: { $sum: 1 } } },
    ]),
    Stamp.aggregate([{ $group: { _id: '$sourceProductId', value: { $sum: 1 } } }]),
  ])

  const totalScans = batches.reduce((s, b) => s + (b.used || 0), 0)
  const activeBatches = batches.filter((b) => b.status === 'active').length
  const redeemedCount = rewards.filter((r) => r.status === 'redeemed').length

  const cashiers = users.map((u) => {
    const redemptions = rewards.filter((r) => r.redeemedBy === u.name).length
    return { ...u.toSafeJSON(), redemptions }
  })

  const scansByProduct = new Map(batchScanAgg.filter((x) => x._id).map((x) => [String(x._id), x.value]))
  const topProducts = [...products]
    .map((p) => ({ id: p._id.toString(), name: p.name, actual: scansByProduct.get(p._id.toString()) || 0, planned: 0 }))
    .sort((a, b) => b.actual - a.actual)
    .slice(0, 5)

  const dayMap = new Map(stampAgg.map((x) => [x._id, x.value]))
  const dailyStamps = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86400000)
    const day = d.toISOString().slice(0, 10)
    return { day, value: dayMap.get(day) || 0 }
  })

  const expectedVsActual = [
    { label: 'الأختام المصدرة', expected: String(totalScans), actual: String(totalScans), tone: 'text-success' },
    { label: 'الدفعات النشطة', expected: String(activeBatches), actual: String(activeBatches), tone: 'text-success' },
    { label: 'الجوايز المستبدلة', expected: String(redeemedCount), actual: String(redeemedCount), tone: 'text-success' },
  ]

  res.json({ success: true, data: { totalScans, activeBatches, cashiers, topProducts, dailyStamps, expectedVsActual } })
})

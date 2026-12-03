import { z } from 'zod'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { ApiError } from '../../utils/ApiError.js'
import { Card } from '../../models/Card.js'
import { Stamp } from '../../models/Stamp.js'
import { Reward } from '../../models/Reward.js'
import { logAudit } from '../../utils/audit.js'
import { dayKey } from '../../utils/time.js'
import { activateCardPendingStamps } from '../scan/scan.controller.js'

async function expireRewards(cardId) {
  await Reward.updateMany({ cardId, status: 'active', expiresAt: { $lte: new Date() } }, { $set: { status: 'expired' } })
}

export const adminListCards = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim()
  let cards = await Card.find().sort({ updatedAt: -1 }).limit(50)
  if (q) {
    cards = cards.filter((c) => c._id.toString().includes(q))
  }
  const data = await Promise.all(cards.map(async (card) => {
    // Activation is scoped to this card and rewards are issued here too, so an
    // admin view behaves like a customer read instead of a global mutation.
    await activateCardPendingStamps(card)
    await expireRewards(card._id)
    const [stamps, rewards] = await Promise.all([
      Stamp.find({ cardId: card._id }).sort({ scanAt: -1 }).limit(100),
      Reward.find({ cardId: card._id }).sort({ issuedAt: -1 }).limit(50),
    ])
    return {
      card: card.toPublicJSON(),
      stamps: stamps.map((s) => ({ id: s._id.toString(), day: s.day, status: s.status, scanAt: s.scanAt, code: s.code, meta: s.meta })),
      rewards: rewards.map((r) => r.toPublicJSON()),
    }
  }))
  res.json({ success: true, data: { cards: data } })
})

export const adminGetCard = asyncHandler(async (req, res) => {
  const card = await Card.findById(req.params.id)
  if (!card) throw new ApiError(404, 'الكارت غير موجود')
  await activateCardPendingStamps(card)
  await expireRewards(card._id)
  const [stamps, rewards] = await Promise.all([
    Stamp.find({ cardId: card._id }).sort({ scanAt: -1 }).limit(200),
    Reward.find({ cardId: card._id }).sort({ issuedAt: -1 }).limit(100),
  ])
  res.json({
    success: true,
    data: {
      card: card.toPublicJSON(),
      stamps: stamps.map((s) => ({ id: s._id.toString(), day: s.day, status: s.status, scanAt: s.scanAt, code: s.code, meta: s.meta })),
      rewards: rewards.map((r) => r.toPublicJSON()),
    },
  })
})

export const suspendCard = asyncHandler(async (req, res) => {
  const schema = z.object({ status: z.enum(['active', 'suspended']) })
  const { status } = schema.parse(req.body)
  const card = await Card.findById(req.params.id)
  if (!card) throw new ApiError(404, 'الكارت غير موجود')
  card.status = status
  await card.save()
  await logAudit({ user: req.user?.name, action: 'تغيير حالة كارت', target: card._id.toString(), meta: status })
  res.json({ success: true, data: { ok: true } })
})

export const grantGoodwill = asyncHandler(async (req, res) => {
  const schema = z.object({ count: z.coerce.number().int().min(1).max(3) })
  const { count } = schema.parse(req.body)
  const card = await Card.findById(req.params.id)
  if (!card) throw new ApiError(404, 'الكارت غير موجود')
  if (card.goodwillStampsGranted > 0) throw new ApiError(400, 'تم منح أختام تعويض لهذا الكارت من قبل')
  const today = dayKey()
  const stamps = Array.from({ length: count }, () => ({
    cardId: card._id,
    day: today,
    status: 'active',
    scanAt: new Date(),
    activatedAt: new Date(),
    code: 'GOODWILL',
    meta: 'goodwill',
  }))
  await Stamp.insertMany(stamps)
  card.goodwillStampsGranted = count
  card.lastActiveDay = today
  await card.save()
  await logAudit({ user: req.user?.name, action: 'اختام تعويض', target: card._id.toString(), meta: `${count} stamps` })
  res.json({ success: true, data: { added: count } })
})

export const transferFrozen = asyncHandler(async (req, res) => {
  const card = await Card.findById(req.params.id)
  if (!card) throw new ApiError(404, 'الكارت غير موجود')
  const result = await Stamp.updateMany({ cardId: card._id, status: 'frozen' }, { $set: { status: 'active', activatedAt: new Date() } })
  await logAudit({ user: req.user?.name, action: 'نقل أختام مجمدة', target: card._id.toString(), meta: `${result.modifiedCount || 0}` })
  res.json({ success: true, data: { moved: result.modifiedCount || 0 } })
})

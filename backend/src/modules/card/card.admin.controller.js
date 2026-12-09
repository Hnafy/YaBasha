import { z } from 'zod'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { ApiError } from '../../utils/ApiError.js'
import { Card } from '../../models/Card.js'
import { Stamp } from '../../models/Stamp.js'
import { Reward } from '../../models/Reward.js'
import { logAudit } from '../../utils/audit.js'
import { dayKey } from '../../utils/time.js'
import { activateCardPendingStamps, maybeIssueReward } from '../scan/scan.controller.js'

async function expireRewards(cardId) {
  await Reward.updateMany({ cardId, status: 'active', expiresAt: { $lte: new Date() } }, { $set: { status: 'expired' } })
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Only cards that have at least one stamp are relevant to the admin cards page.
// A customer's first scan creates that stamp, so they appear here immediately.
export const adminListCards = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim()
  const regex = q ? new RegExp(escapeRegExp(q), 'i') : null

  const stampedCardIds = await Stamp.distinct('cardId')
  let cards = stampedCardIds.length
    ? await Card.find({ _id: { $in: stampedCardIds } }).sort({ updatedAt: -1 })
    : []

  if (regex) {
    const [stampMatches, rewardMatches] = await Promise.all([
      Stamp.distinct('cardId', { code: regex }),
      Reward.distinct('cardId', { shortCode: regex }),
    ])
    const matchedIds = new Set([...stampMatches, ...rewardMatches].map(String))
    cards = cards.filter((card) => regex.test(card._id.toString()) || matchedIds.has(card._id.toString()))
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
  await maybeIssueReward({ card })
  await logAudit({ user: req.user?.name, action: 'اختام تعويض', target: card._id.toString(), meta: `${count} stamps` })
  res.json({ success: true, data: { added: count } })
})

export const freezeCardStamps = asyncHandler(async (req, res) => {
  const card = await Card.findById(req.params.id)
  if (!card) throw new ApiError(404, 'الكارت غير موجود')
  // Only active stamps are frozen; pending stamps still follow their normal
  // next-day activation, and frozen stamps can be restored by transferFrozen.
  const result = await Stamp.updateMany(
    { cardId: card._id, status: 'active' },
    { $set: { status: 'frozen' } },
  )
  const frozen = result.modifiedCount || 0
  await logAudit({ user: req.user?.name, action: 'تجميد أختام', target: card._id.toString(), meta: `${frozen}` })
  res.json({ success: true, data: { frozen } })
})

export const transferFrozen = asyncHandler(async (req, res) => {
  const card = await Card.findById(req.params.id)
  if (!card) throw new ApiError(404, 'الكارت غير موجود')
  const result = await Stamp.updateMany({ cardId: card._id, status: 'frozen' }, { $set: { status: 'active', activatedAt: new Date() } })
  if ((result.modifiedCount || 0) > 0) {
    await maybeIssueReward({ card })
  }
  await logAudit({ user: req.user?.name, action: 'نقل أختام مجمدة', target: card._id.toString(), meta: `${result.modifiedCount || 0}` })
  res.json({ success: true, data: { moved: result.modifiedCount || 0 } })
})

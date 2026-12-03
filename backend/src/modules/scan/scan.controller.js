import { z } from 'zod'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { ApiError } from '../../utils/ApiError.js'
import { QrCode } from '../../models/QrCode.js'
import { Batch } from '../../models/Batch.js'
import { Stamp } from '../../models/Stamp.js'
import { Reward } from '../../models/Reward.js'
import { Setting } from '../../models/Setting.js'
import { getOrCreateCard, ensureDevice, createShortRewardCode } from '../../utils/cardToken.js'
import { logAudit } from '../../utils/audit.js'
import { dayKey, pendingStampActivationFilter } from '../../utils/time.js'

const scanSchema = z.object({
  code: z.string().min(1),
  deviceId: z.string().optional(),
  deviceLabel: z.string().optional(),
})

async function getSettings() {
  let doc = await Setting.findOne({ key: 'main' })
  if (!doc) doc = await Setting.create({ key: 'main' })
  return doc
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export async function maybeIssueReward({ card, batch }) {
  const activeCount = await Stamp.countDocuments({ cardId: card._id, status: 'active' })
  if (activeCount < batch.requiredStamps) return null

  const toConsume = await Stamp.find({ cardId: card._id, status: 'active' }).sort({ activatedAt: 1, scanAt: 1 }).limit(batch.requiredStamps)
  if (toConsume.length < batch.requiredStamps) return null

  await Stamp.updateMany({ _id: { $in: toConsume.map((s) => s._id) } }, { $set: { status: 'consumed' } })

  let shortCode = createShortRewardCode()
  for (let i = 0; i < 5; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const exists = await Reward.findOne({ shortCode })
    if (!exists) break
    shortCode = createShortRewardCode()
  }

  const reward = await Reward.create({
    cardId: card._id,
    batchId: batch._id,
    productId: batch.rewardProductId,
    shortCode,
    status: 'active',
    issuedAt: new Date(),
    expiresAt: addDays(new Date(), 7),
  })
  card.completedCycles += 1
  await card.save()
  return reward
}

export const scanCode = asyncHandler(async (req, res) => {
  const { code, deviceId, deviceLabel } = scanSchema.parse(req.body)
  const { card } = await getOrCreateCard(req, res)
  if (card.status === 'suspended') throw new ApiError(403, 'الكارت موقوف')

  const qr = await QrCode.findOne({ code: code.trim() })
  if (!qr) {
    return res.json({ success: true, data: { status: 'invalid' } })
  }
  if (qr.status === 'used') {
    return res.json({ success: true, data: { status: 'used' } })
  }
  if (qr.status !== 'unused') {
    return res.json({ success: true, data: { status: 'expired' } })
  }

  const batch = await Batch.findById(qr.batchId)
  if (!batch) return res.json({ success: true, data: { status: 'invalid' } })
  if (!['active', 'scheduled'].includes(batch.status)) {
    return res.json({ success: true, data: { status: 'expired' } })
  }

  const settings = await getSettings()
  const today = dayKey()

  // Activate this card's pending stamps from previous days only.
  // Every query is scoped by cardId so another customer's activity never affects this card.
  const activationFilter = { cardId: card._id, ...pendingStampActivationFilter() }
  const pendingToActivate = await Stamp.find(activationFilter).select('batchId').lean()
  if (pendingToActivate.length) {
    await Stamp.updateMany(activationFilter, { $set: { status: 'active', activatedAt: new Date() } })
    const batchIds = [...new Set(pendingToActivate.map((s) => String(s.batchId || '')).filter(Boolean))]
    for (const batchId of batchIds) {
      // eslint-disable-next-line no-await-in-loop
      const pendingBatch = await Batch.findById(batchId)
      if (pendingBatch) {
        // eslint-disable-next-line no-await-in-loop
        await maybeIssueReward({ card, batch: pendingBatch })
      }
    }
  }

  // First stamp of the day is active immediately; extra scans that same day stay pending until tomorrow.
  // "Consumed" is included so a reward reset does not allow a second active stamp on the same day.
  const alreadyStampedToday = await Stamp.exists({ cardId: card._id, day: today, status: { $in: ['active', 'pending', 'consumed'] } })
  const stampStatus = alreadyStampedToday ? 'pending' : 'active'
  const pendingCount = await Stamp.countDocuments({ cardId: card._id, status: 'pending' })
  if (stampStatus === 'pending' && pendingCount >= settings.maxPendingStamps) {
    return res.json({ success: true, data: { status: 'limit' } })
  }

  qr.status = 'used'
  qr.usedAt = new Date()
  await qr.save()

  batch.used = Math.min(batch.quantity, (batch.used || 0) + 1)
  await batch.save()

  const nextDeviceId = ensureDevice(card, deviceId, deviceLabel || 'جهاز العميل')

  const stamp = await Stamp.create({
    cardId: card._id,
    qrCodeId: qr._id,
    batchId: batch._id,
    sourceProductId: batch.sourceProductId,
    code: qr.code,
    day: today,
    status: stampStatus,
    scanAt: new Date(),
    activatedAt: stampStatus === 'active' ? new Date() : null,
  })

  const reward = stampStatus === 'active' ? await maybeIssueReward({ card, batch }) : null
  await card.save()

  await logAudit({ user: 'system', action: 'مسح QR', target: qr.code, meta: `card:${card._id} batch:${batch.code} stamp:${stampStatus}` })

  const [activeCount, totalPendingCount] = await Promise.all([
    Stamp.countDocuments({ cardId: card._id, status: 'active' }),
    Stamp.countDocuments({ cardId: card._id, status: 'pending' }),
  ])
  // Count both active and pending stamps so the new stamp gets the next number on the card.
  const stampNumber = activeCount + totalPendingCount
  res.json({
    success: true,
    data: {
      status: 'success',
      stampStatus,
      day: today,
      stampNumber,
      reward: reward ? reward.toPublicJSON() : null,
      cardId: card._id.toString(),
      deviceId: nextDeviceId,
      completed: Boolean(reward),
    },
  })
})

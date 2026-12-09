import { z } from 'zod'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { ApiError } from '../../utils/ApiError.js'
import { QrCode } from '../../models/QrCode.js'
import { Batch } from '../../models/Batch.js'
import { Card } from '../../models/Card.js'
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
  try {
    return await Setting.findOneAndUpdate(
      { key: 'main' },
      { $setOnInsert: { key: 'main' } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
  } catch (err) {
    // Concurrent first scans can both try to upsert the singleton document.
    if (err?.code === 11000) return Setting.findOne({ key: 'main' })
    throw err
  }
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export async function maybeIssueReward({ card, batch = null }) {
  const targetBatch = batch || (await Batch.findOne({ status: 'active' }).sort({ createdAt: -1 }))
  if (!targetBatch) return null

  const activeCount = await Stamp.countDocuments({ cardId: card._id, status: 'active' })
  if (activeCount < targetBatch.requiredStamps) return null

  const toConsume = await Stamp.find({ cardId: card._id, status: 'active' }).sort({ activatedAt: 1, scanAt: 1, _id: 1 }).limit(targetBatch.requiredStamps)
  if (toConsume.length < targetBatch.requiredStamps) return null

  const consumed = await Stamp.updateMany(
    { _id: { $in: toConsume.map((s) => s._id) }, status: 'active' },
    { $set: { status: 'consumed' } },
  )
  // Another concurrent request may have consumed the same stamps first.
  if ((consumed.modifiedCount || 0) !== toConsume.length) return null

  let shortCode = createShortRewardCode()
  for (let i = 0; i < 5; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const exists = await Reward.findOne({ shortCode })
    if (!exists) break
    shortCode = createShortRewardCode()
  }

  const reward = await Reward.create({
    cardId: card._id,
    batchId: targetBatch._id,
    productId: targetBatch.rewardProductId,
    shortCode,
    status: 'active',
    issuedAt: new Date(),
    expiresAt: addDays(new Date(), 7),
  })
  card.completedCycles += 1
  await card.save()
  return reward
}

// Activate the eligible pending stamps of one card only and issue any reward
// that becomes due. Safe to call from the scheduler, scan flow or read paths;
// running it more than once (even concurrently) never activates a stamp twice.
export async function activateCardPendingStamps(card, now = new Date()) {
  const filter = { cardId: card._id, ...pendingStampActivationFilter(now) }
  const pending = await Stamp.find(filter).select('batchId').lean()
  if (!pending.length) return { activated: 0 }

  const result = await Stamp.updateMany(filter, { $set: { status: 'active', activatedAt: now } })
  const activated = result.modifiedCount || 0
  if (!activated) return { activated: 0 }

  const batchIds = [...new Set(pending.map((s) => String(s.batchId || '')).filter(Boolean))]
  for (const batchId of batchIds) {
    // eslint-disable-next-line no-await-in-loop
    const batch = await Batch.findById(batchId)
    if (batch) {
      // eslint-disable-next-line no-await-in-loop
      await maybeIssueReward({ card, batch })
    }
  }
  return { activated }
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
  await activateCardPendingStamps(card)

  // First stamp of the day is active immediately; extra scans that same day stay pending until tomorrow.
  // "Consumed" is included so a reward reset does not allow a second active stamp on the same day.
  const alreadyStampedToday = await Stamp.exists({ cardId: card._id, day: today, status: { $in: ['active', 'pending', 'consumed'] } })
  if (alreadyStampedToday) {
    // Keep the atomic daily claim in sync for cards created before lastActiveDay existed.
    await Card.updateOne({ _id: card._id, lastActiveDay: { $ne: today } }, { $set: { lastActiveDay: today } })
    const pendingCount = await Stamp.countDocuments({ cardId: card._id, status: 'pending' })
    if (pendingCount >= settings.maxPendingStamps) {
      return res.json({ success: true, data: { status: 'limit' } })
    }
  }

  // Claim the QR atomically so duplicate concurrent scans can never create two stamps.
  const now = new Date()
  const claimedQr = await QrCode.findOneAndUpdate(
    { _id: qr._id, status: 'unused' },
    { $set: { status: 'used', usedAt: now } },
    { new: true },
  )
  if (!claimedQr) {
    return res.json({ success: true, data: { status: 'used' } })
  }

  // Claim the single active stamp slot of the day atomically.
  // One of two simultaneous first scans wins; the other falls back to pending.
  let stampStatus = 'pending'
  if (!alreadyStampedToday) {
    const claimedActiveDay = await Card.findOneAndUpdate(
      { _id: card._id, lastActiveDay: { $ne: today } },
      { $set: { lastActiveDay: today } },
    )
    if (claimedActiveDay) stampStatus = 'active'
  }

  if (stampStatus === 'pending') {
    const pendingCount = await Stamp.countDocuments({ cardId: card._id, status: 'pending' })
    if (pendingCount >= settings.maxPendingStamps) {
      // The limit was reached concurrently, so give the QR back to the customer.
      await QrCode.updateOne({ _id: claimedQr._id, status: 'used' }, { $set: { status: 'unused', usedAt: null } })
      return res.json({ success: true, data: { status: 'limit' } })
    }
  }

  await Batch.updateOne({ _id: batch._id, used: { $lt: batch.quantity } }, { $inc: { used: 1 } })

  const nextDeviceId = ensureDevice(card, deviceId, deviceLabel || 'جهاز العميل')

  const stamp = await Stamp.create({
    cardId: card._id,
    qrCodeId: claimedQr._id,
    batchId: batch._id,
    sourceProductId: batch.sourceProductId,
    code: claimedQr.code,
    day: today,
    status: stampStatus,
    scanAt: now,
    activatedAt: stampStatus === 'active' ? now : null,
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

import { z } from 'zod'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { ApiError } from '../../utils/ApiError.js'
import { Stamp } from '../../models/Stamp.js'
import { Reward } from '../../models/Reward.js'
import { Card } from '../../models/Card.js'
import { Product } from '../../models/Product.js'
import { Batch } from '../../models/Batch.js'
import { getOrCreateCard, ensureDevice, createRecoveryCode, createTransferCode, hashRecoveryCode, compareRecoveryCode, setCardCookie } from '../../utils/cardToken.js'
import { logAudit } from '../../utils/audit.js'
import { pendingStampActivationFilter } from '../../utils/time.js'
import { maybeIssueReward } from '../scan/scan.controller.js'

function cleanRecovery(code) {
  return String(code || '').replace(/[^0-9A-Z]/gi, '').toUpperCase()
}

async function expireRewards(cardId) {
  await Reward.updateMany({ cardId, status: 'active', expiresAt: { $lte: new Date() } }, { $set: { status: 'expired' } })
}

export const getCard = asyncHandler(async (req, res) => {
  const { card } = await getOrCreateCard(req, res)
  const deviceId = req.header('x-device-id') || null
  const nextDeviceId = ensureDevice(card, deviceId, req.header('x-device-label') || 'جهاز العميل')

  const activationFilter = { cardId: card._id, ...pendingStampActivationFilter() }
  const pendingToActivate = await Stamp.find(activationFilter).select('batchId').lean()
  if (pendingToActivate.length) {
    await Stamp.updateMany(activationFilter, { $set: { status: 'active', activatedAt: new Date() } })
    const batchIds = [...new Set(pendingToActivate.map((s) => String(s.batchId || '')).filter(Boolean))]
    for (const batchId of batchIds) {
      // eslint-disable-next-line no-await-in-loop
      const batch = await Batch.findById(batchId)
      if (batch) {
        // eslint-disable-next-line no-await-in-loop
        await maybeIssueReward({ card, batch })
      }
    }
  }
  await expireRewards(card._id)
  await card.save()

  const [stamps, rewards, activeBatch] = await Promise.all([
    Stamp.find({ cardId: card._id }).sort({ scanAt: -1 }).limit(200),
    Reward.find({ cardId: card._id }).sort({ issuedAt: -1 }).limit(100),
    Batch.findOne({ status: 'active' }).sort({ createdAt: -1 }),
  ])

  let activeCampaign = null
  if (activeBatch) {
    const rewardProduct = await Product.findById(activeBatch.rewardProductId)
    activeCampaign = {
      id: activeBatch._id.toString(),
      name: activeBatch.name,
      requiredStamps: activeBatch.requiredStamps,
      rewardProductId: activeBatch.rewardProductId.toString(),
      rewardName: rewardProduct?.name || 'جايزة',
    }
  }

  res.json({
    success: true,
    data: {
      card: card.toPublicJSON(nextDeviceId),
      deviceId: nextDeviceId,
      activeCampaign,
      stamps: stamps.map((s) => ({
        id: s._id.toString(),
        day: s.day,
        status: s.status,
        scanAt: s.scanAt,
        code: s.code,
        meta: s.meta,
      })),
      rewards: rewards.map((r) => r.toPublicJSON()),
    },
  })
})

export const createRecovery = asyncHandler(async (req, res) => {
  const { card } = await getOrCreateCard(req, res)
  const code = createRecoveryCode()
  card.recoveryCodeHash = await hashRecoveryCode(code)
  card.recoveryCodeIssuedAt = new Date()
  card.savedMethod = 'recovery'
  await card.save()
  await logAudit({ user: 'system', action: 'إنشاء كود استرجاع', target: card._id.toString(), meta: 'recovery code rotated' })
  res.json({ success: true, data: { code } })
})

export const recoverCard = asyncHandler(async (req, res) => {
  const schema = z.object({ code: z.string().min(1), deviceId: z.string().optional(), deviceLabel: z.string().optional() })
  const { code, deviceId, deviceLabel } = schema.parse(req.body)
  const clean = cleanRecovery(code)
  if (clean.length < 8) {
    return res.status(400).json({ success: false, data: { status: 'invalid', message: 'الكود غير صحيح' } })
  }

  const now = new Date()
  const candidates = await Card.find({ recoveryCodeHash: { $ne: null }, status: { $ne: 'merged' } }).limit(500)

  // Enforce lockout for any card currently locked; if client is trying random codes while locked, block.
  const locked = candidates.find((c) => c.recoveryLockedUntil && c.recoveryLockedUntil > now)
  if (locked) {
    return res.status(429).json({
      success: false,
      data: {
        status: 'locked',
        message: 'استنى 15 دقيقة وحاول تاني.',
        lockedUntil: locked.recoveryLockedUntil,
        remainingAttempts: 0,
      },
    })
  }

  let matched = null
  for (const c of candidates) {
    // eslint-disable-next-line no-await-in-loop
    if (await compareRecoveryCode(clean, c.recoveryCodeHash)) { matched = c; break }
  }

  if (!matched) {
    // Apply attempt to the most recently issued recovery card as anti-bruteforce fallback.
    const target = candidates.sort((a, b) => (b.recoveryCodeIssuedAt?.getTime() || 0) - (a.recoveryCodeIssuedAt?.getTime() || 0))[0]
    if (target) {
      target.recoveryFailedAttempts = (target.recoveryFailedAttempts || 0) + 1
      if (target.recoveryFailedAttempts >= 5) {
        target.recoveryLockedUntil = new Date(Date.now() + 15 * 60 * 1000)
        target.recoveryFailedAttempts = 0
        await target.save()
        await logAudit({ user: 'system', action: 'قفل استرجاع كارت', target: target._id.toString(), meta: 'too many recovery attempts' })
        return res.status(429).json({
          success: false,
          data: { status: 'locked', message: 'استنى 15 دقيقة وحاول تاني.', lockedUntil: target.recoveryLockedUntil, remainingAttempts: 0 },
        })
      }
      await target.save()
      return res.status(400).json({
        success: false,
        data: { status: 'invalid', message: 'الكود غير صحيح', remainingAttempts: Math.max(0, 5 - target.recoveryFailedAttempts) },
      })
    }
    return res.status(400).json({ success: false, data: { status: 'invalid', message: 'الكود غير صحيح' } })
  }

  if (matched.recoveryLockedUntil && matched.recoveryLockedUntil > now) {
    return res.status(429).json({
      success: false,
      data: { status: 'locked', message: 'استنى 15 دقيقة وحاول تاني.', lockedUntil: matched.recoveryLockedUntil, remainingAttempts: 0 },
    })
  }

  const nextCode = createRecoveryCode()
  matched.recoveryCodeHash = await hashRecoveryCode(nextCode)
  matched.recoveryCodeIssuedAt = new Date()
  matched.recoveryFailedAttempts = 0
  matched.recoveryLockedUntil = null
  matched.savedMethod = 'recovery'
  const nextDeviceId = ensureDevice(matched, deviceId, deviceLabel || 'جهاز مسترجع')
  await matched.save()
  setCardCookie(res, matched.token)
  await logAudit({ user: 'system', action: 'استرجاع كارت', target: matched._id.toString(), meta: 'recovered by recovery code' })

  res.json({ success: true, data: { status: 'success', code: nextCode, deviceId: nextDeviceId } })
})

export const saveCardMethod = asyncHandler(async (req, res) => {
  const schema = z.object({ method: z.enum(['recovery']) })
  const { method } = schema.parse(req.body)
  const { card } = await getOrCreateCard(req, res)
  card.savedMethod = method
  await card.save()
  res.json({ success: true, data: { card: card.toPublicJSON(req.header('x-device-id')) } })
})

export const createTransfer = asyncHandler(async (req, res) => {
  const { card } = await getOrCreateCard(req, res)
  const code = createTransferCode()
  card.transferCodeHash = await hashRecoveryCode(code)
  card.transferCodeExpiresAt = new Date(Date.now() + 5 * 60 * 1000)
  await card.save()
  await logAudit({ user: 'system', action: 'إنشاء رمز نقل كارت', target: card._id.toString(), meta: 'transfer code created' })
  res.json({ success: true, data: { code, expiresAt: card.transferCodeExpiresAt } })
})

export const claimTransfer = asyncHandler(async (req, res) => {
  const schema = z.object({ code: z.string().min(1), deviceId: z.string().optional(), deviceLabel: z.string().optional() })
  const { code, deviceId, deviceLabel } = schema.parse(req.body)
  const clean = cleanRecovery(code)
  if (clean.length < 8) throw new ApiError(400, 'رمز النقل غير صحيح')

  const now = new Date()
  const candidates = await Card.find({ transferCodeHash: { $ne: null }, transferCodeExpiresAt: { $gt: now }, status: { $ne: 'merged' } }).limit(200)
  let matched = null
  for (const c of candidates) {
    // eslint-disable-next-line no-await-in-loop
    if (await compareRecoveryCode(clean, c.transferCodeHash)) { matched = c; break }
  }
  if (!matched) throw new ApiError(400, 'رمز النقل غير صحيح أو انتهت صلاحيته')

  matched.transferCodeHash = null
  matched.transferCodeExpiresAt = null
  const nextDeviceId = ensureDevice(matched, deviceId, deviceLabel || 'جهاز جديد')
  matched.newDeviceBanner = true
  await matched.save()
  setCardCookie(res, matched.token)
  await logAudit({ user: 'system', action: 'نقل كارت لجهاز جديد', target: matched._id.toString(), meta: 'transfer claimed' })
  res.json({ success: true, data: { ok: true, deviceId: nextDeviceId } })
})

export const listDevices = asyncHandler(async (req, res) => {
  const { card } = await getOrCreateCard(req, res)
  res.json({ success: true, data: { devices: card.toPublicJSON(req.header('x-device-id')).devices } })
})

export const revokeDevice = asyncHandler(async (req, res) => {
  const { card } = await getOrCreateCard(req, res)
  const id = req.params.id
  card.devices = card.devices.filter((d) => d.deviceId !== id)
  if (!card.devices.some((d) => d.current) && card.devices[0]) card.devices[0].current = true
  await card.save()
  await logAudit({ user: 'system', action: 'فصل جهاز', target: card._id.toString(), meta: id })
  res.json({ success: true, data: { devices: card.toPublicJSON(req.header('x-device-id')).devices } })
})

export const clearBanner = asyncHandler(async (req, res) => {
  const { card } = await getOrCreateCard(req, res)
  card.newDeviceBanner = false
  await card.save()
  res.json({ success: true, data: { ok: true } })
})

export const adminGetCard = asyncHandler(async (req, res) => {
  const card = await Card.findById(req.params.id)
  if (!card) throw new ApiError(404, 'الكارت غير موجود')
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

export const adminListCards = asyncHandler(async (req, res) => {
  const cards = await Card.find().sort({ createdAt: -1 }).limit(50)
  res.json({ success: true, data: { cards: cards.map((c) => c.toPublicJSON()) } })
})

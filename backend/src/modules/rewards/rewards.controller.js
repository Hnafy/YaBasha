import { z } from 'zod'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { ApiError } from '../../utils/ApiError.js'
import { Reward } from '../../models/Reward.js'
import { Product } from '../../models/Product.js'
import { logAudit } from '../../utils/audit.js'
import { createShortRewardCode } from '../../utils/cardToken.js'

async function expireIfNeeded(reward) {
  if (reward.status === 'active' && reward.expiresAt <= new Date()) {
    reward.status = 'expired'
    await reward.save()
  }
  return reward
}

export const previewReward = asyncHandler(async (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase()
  if (!code) throw new ApiError(400, 'الكود مطلوب')
  const reward = await Reward.findOne({ shortCode: code })
  if (!reward) return res.json({ success: true, data: { status: 'invalid' } })
  await expireIfNeeded(reward)
  const product = await Product.findById(reward.productId)
  res.json({ success: true, data: { status: reward.status, reward: reward.toPublicJSON(), product } })
})

export const confirmRedeem = asyncHandler(async (req, res) => {
  const schema = z.object({ code: z.string().min(1) })
  const { code } = schema.parse(req.body)
  const reward = await Reward.findOne({ shortCode: code.trim().toUpperCase() })
  if (!reward) return res.json({ success: true, data: { status: 'invalid' } })
  await expireIfNeeded(reward)
  if (reward.status !== 'active') {
    return res.json({ success: true, data: { status: reward.status, reward: reward.toPublicJSON() } })
  }
  reward.status = 'redeemed'
  reward.redeemedAt = new Date()
  reward.redeemedBy = req.user?.name || 'كاشير'
  reward.redeemedByUserId = req.user?._id || null
  await reward.save()
  await logAudit({ user: req.user?.name, action: 'استبدال جايزة', target: reward.shortCode, meta: reward.productId.toString() })
  res.json({ success: true, data: { status: 'success', reward: reward.toPublicJSON() } })
})

export const voidReward = asyncHandler(async (req, res) => {
  const schema = z.object({ reason: z.string().min(1) })
  const { reason } = schema.parse(req.body)
  const reward = await Reward.findById(req.params.id)
  if (!reward) throw new ApiError(404, 'الجايزة غير موجودة')
  reward.status = 'void'
  reward.voidReason = reason
  await reward.save()
  await logAudit({ user: req.user?.name, action: 'إلغاء جايزة', target: reward.shortCode, meta: reason })
  res.json({ success: true, data: { reward: reward.toPublicJSON() } })
})

export const reissueReward = asyncHandler(async (req, res) => {
  const schema = z.object({ reason: z.string().min(1) })
  const { reason } = schema.parse(req.body)
  const reward = await Reward.findById(req.params.id)
  if (!reward) throw new ApiError(404, 'الجايزة غير موجودة')
  if (reward.status !== 'expired') throw new ApiError(400, 'يمكن إعادة إصدار الجوايز المنتهية فقط')
  if (reward.reissueFromId) throw new ApiError(400, 'تمت إعادة إصدار هذه الجايزة من قبل')
  let shortCode = createShortRewardCode()
  for (let i = 0; i < 5; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const exists = await Reward.findOne({ shortCode })
    if (!exists) break
    shortCode = createShortRewardCode()
  }
  const next = await Reward.create({
    cardId: reward.cardId,
    batchId: reward.batchId,
    productId: reward.productId,
    shortCode,
    status: 'active',
    issuedAt: new Date(),
    expiresAt: new Date(Date.now() + 7 * 86400000),
    reissueFromId: reward._id,
  })
  reward.reissueFromId = next._id
  await reward.save()
  await logAudit({ user: req.user?.name, action: 'إعادة إصدار جايزة', target: reward.shortCode, meta: `${reason} -> ${next.shortCode}` })
  res.json({ success: true, data: { reward: next.toPublicJSON() } })
})

export const listRewards = asyncHandler(async (req, res) => {
  const rewards = await Reward.find().sort({ createdAt: -1 }).limit(200)
  await Promise.all(rewards.map((r) => expireIfNeeded(r)))
  res.json({ success: true, data: { rewards: rewards.map((r) => r.toPublicJSON()) } })
})

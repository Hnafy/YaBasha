import crypto from 'crypto'
import { z } from 'zod'
import { Batch } from '../../models/Batch.js'
import { QrCode } from '../../models/QrCode.js'
import { Product } from '../../models/Product.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { logAudit } from '../../utils/audit.js'

const batchSchema = z.object({
  name: z.string().min(1),
  sourceProductId: z.string().min(1),
  rewardProductId: z.string().min(1),
  requiredStamps: z.coerce.number().int().min(1).max(50),
  quantity: z.coerce.number().int().min(1).max(5000),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  status: z.enum(['draft', 'scheduled', 'active', 'completed', 'paused']).optional(),
  targetRate: z.coerce.number().optional(),
  expectedRedemption: z.coerce.number().optional(),
  expectedScanRate: z.coerce.number().optional(),
})

function makeCode() {
  return `YB${crypto.randomBytes(4).toString('hex').toUpperCase()}`
}

function makeBatchCode() {
  return `B-${Math.floor(1000 + Math.random() * 9000)}`
}

async function ensureProducts(sourceProductId, rewardProductId) {
  const [source, reward] = await Promise.all([Product.findById(sourceProductId), Product.findById(rewardProductId)])
  if (!source || !reward) throw new ApiError(400, 'المنتج المصدر أو الجايزة غير موجود')
}

export const listBatches = asyncHandler(async (req, res) => {
  const batches = await Batch.find().sort({ createdAt: -1 })
  res.json({ success: true, data: { batches } })
})

export const getBatch = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id)
  if (!batch) throw new ApiError(404, 'الدفعة غير موجودة')
  res.json({ success: true, data: { batch } })
})

export const createBatch = asyncHandler(async (req, res) => {
  const data = batchSchema.parse(req.body)
  await ensureProducts(data.sourceProductId, data.rewardProductId)
  const batch = await Batch.create({
    ...data,
    code: makeBatchCode(),
    status: data.status || 'draft',
    targetRate: data.targetRate ?? 15,
    expectedRedemption: data.expectedRedemption ?? 60,
    expectedScanRate: data.expectedScanRate ?? 70,
  })

  const codes = Array.from({ length: batch.quantity }, () => ({ batchId: batch._id, code: makeCode(), status: 'unused' }))
  await QrCode.insertMany(codes, { ordered: false }).catch(() => {})

  await logAudit({ user: req.user?.name, action: 'إنشاء دفعة QR', target: batch.code, meta: `${batch.quantity} كود · ${batch.name}` })
  res.status(201).json({ success: true, data: { batch } })
})

export const updateBatch = asyncHandler(async (req, res) => {
  const data = batchSchema.partial().parse(req.body)
  const batch = await Batch.findById(req.params.id)
  if (!batch) throw new ApiError(404, 'الدفعة غير موجودة')
  if (data.sourceProductId || data.rewardProductId) {
    await ensureProducts(data.sourceProductId || batch.sourceProductId, data.rewardProductId || batch.rewardProductId)
  }
  const oldQty = batch.quantity
  Object.assign(batch, data)
  await batch.save()

  if (data.quantity && data.quantity > oldQty) {
    const extra = Array.from({ length: data.quantity - oldQty }, () => ({ batchId: batch._id, code: makeCode(), status: 'unused' }))
    await QrCode.insertMany(extra, { ordered: false }).catch(() => {})
  }

  await logAudit({ user: req.user?.name, action: 'تعديل دفعة QR', target: batch.code, meta: batch.name })
  res.json({ success: true, data: { batch } })
})

export const updateBatchStatus = asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(['draft', 'scheduled', 'active', 'completed', 'paused']) }).parse(req.body)
  const batch = await Batch.findById(req.params.id)
  if (!batch) throw new ApiError(404, 'الدفعة غير موجودة')
  batch.status = status
  await batch.save()
  await logAudit({ user: req.user?.name, action: 'تغيير حالة دفعة QR', target: batch.code, meta: status })
  res.json({ success: true, data: { batch } })
})

export const duplicateBatch = asyncHandler(async (req, res) => {
  const source = await Batch.findById(req.params.id)
  if (!source) throw new ApiError(404, 'الدفعة غير موجودة')
  const batch = await Batch.create({
    name: `${source.name} - نسخة`,
    code: makeBatchCode(),
    sourceProductId: source.sourceProductId,
    rewardProductId: source.rewardProductId,
    requiredStamps: source.requiredStamps,
    quantity: source.quantity,
    used: 0,
    startDate: source.startDate,
    endDate: source.endDate,
    status: 'draft',
    targetRate: source.targetRate,
    expectedRedemption: source.expectedRedemption,
    expectedScanRate: source.expectedScanRate,
  })
  const codes = Array.from({ length: batch.quantity }, () => ({ batchId: batch._id, code: makeCode(), status: 'unused' }))
  await QrCode.insertMany(codes, { ordered: false }).catch(() => {})
  await logAudit({ user: req.user?.name, action: 'نسخ دفعة QR', target: batch.code, meta: `من ${source.code}` })
  res.status(201).json({ success: true, data: { batch } })
})

export const deleteBatch = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id)
  if (!batch) throw new ApiError(404, 'الدفعة غير موجودة')
  if (batch.status !== 'draft') throw new ApiError(400, 'يمكن حذف المسودة فقط')
  await QrCode.deleteMany({ batchId: batch._id })
  await batch.deleteOne()
  await logAudit({ user: req.user?.name, action: 'حذف دفعة QR', target: batch.code, meta: batch.name })
  res.json({ success: true, data: { ok: true } })
})

export const getBatchCodes = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id)
  if (!batch) throw new ApiError(404, 'الدفعة غير موجودة')
  const limit = Math.min(Number(req.query.limit) || 200, 1000)
  const codes = await QrCode.find({ batchId: batch._id }).sort({ createdAt: 1 }).limit(limit).select('code status')
  res.json({ success: true, data: { codes: codes.map((c) => ({ code: c.code, status: c.status })) } })
})

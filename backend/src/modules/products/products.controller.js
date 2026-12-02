import { z } from 'zod'
import { Product } from '../../models/Product.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { logAudit } from '../../utils/audit.js'

const schema = z.object({
  name: z.string().min(1),
  price: z.coerce.number().min(0),
  profit: z.coerce.number().min(0),
  active: z.boolean().optional(),
})

export const listProducts = asyncHandler(async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 })
  res.json({ success: true, data: { products } })
})

export const createProduct = asyncHandler(async (req, res) => {
  const data = schema.parse(req.body)
  if (data.profit > data.price) throw new ApiError(400, 'الربح لا يمكن أن يكون أكبر من السعر')
  const product = await Product.create(data)
  await logAudit({ user: req.user?.name, action: 'إضافة منتج', target: product.name, meta: `${product.price} ج · ربح ${product.profit} ج` })
  res.status(201).json({ success: true, data: { product } })
})

export const updateProduct = asyncHandler(async (req, res) => {
  const data = schema.partial().parse(req.body)
  if (data.profit !== undefined && data.price !== undefined && data.profit > data.price) {
    throw new ApiError(400, 'الربح لا يمكن أن يكون أكبر من السعر')
  }
  const product = await Product.findById(req.params.id)
  if (!product) throw new ApiError(404, 'المنتج غير موجود')
  if (data.profit !== undefined && data.price === undefined && data.profit > product.price) {
    throw new ApiError(400, 'الربح لا يمكن أن يكون أكبر من السعر')
  }
  if (data.price !== undefined && data.profit === undefined && product.profit > data.price) {
    throw new ApiError(400, 'الربح لا يمكن أن يكون أكبر من السعر')
  }
  Object.assign(product, data)
  await product.save()
  await logAudit({ user: req.user?.name, action: 'تعديل منتج', target: product.id, meta: Object.entries(data).map(([k,v]) => `${k}: ${v}`).join(' · ') })
  res.json({ success: true, data: { product } })
})

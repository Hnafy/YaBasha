import mongoose from 'mongoose'

const stampSchema = new mongoose.Schema(
  {
    cardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Card', required: true, index: true },
    qrCodeId: { type: mongoose.Schema.Types.ObjectId, ref: 'QrCode', default: null },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', default: null },
    sourceProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    code: { type: String, default: '' },
    day: { type: String, required: true },
    status: { type: String, enum: ['pending', 'active', 'frozen', 'consumed', 'void'], default: 'active' },
    scanAt: { type: Date, default: Date.now },
    activatedAt: { type: Date, default: null },
    cycle: { type: Number, default: 0 },
    meta: { type: String, default: '' },
  },
  { timestamps: true },
)

stampSchema.index({ cardId: 1, day: 1 })

export const Stamp = mongoose.model('Stamp', stampSchema)

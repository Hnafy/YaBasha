import mongoose from 'mongoose'

const qrCodeSchema = new mongoose.Schema(
  {
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    code: { type: String, required: true, unique: true, trim: true },
    status: { type: String, enum: ['unused', 'used', 'void', 'expired'], default: 'unused' },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true },
)

export const QrCode = mongoose.model('QrCode', qrCodeSchema)

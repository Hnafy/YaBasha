import mongoose from 'mongoose'

const batchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true },
    sourceProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    rewardProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    requiredStamps: { type: Number, required: true, min: 1 },
    quantity: { type: Number, required: true, min: 1 },
    used: { type: Number, default: 0, min: 0 },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'active', 'completed', 'paused'],
      default: 'draft',
    },
    targetRate: { type: Number, default: 15 },
    expectedRedemption: { type: Number, default: 60 },
    expectedScanRate: { type: Number, default: 70 },
  },
  { timestamps: true },
)

batchSchema.methods.toJSON = function toJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    code: this.code,
    sourceProductId: this.sourceProductId.toString(),
    rewardProductId: this.rewardProductId.toString(),
    requiredStamps: this.requiredStamps,
    quantity: this.quantity,
    used: this.used,
    startDate: this.startDate,
    endDate: this.endDate,
    status: this.status,
    targetRate: this.targetRate,
    expectedRedemption: this.expectedRedemption,
    expectedScanRate: this.expectedScanRate,
    createdAt: this.createdAt,
  }
}

export const Batch = mongoose.model('Batch', batchSchema)

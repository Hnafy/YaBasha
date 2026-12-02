import mongoose from 'mongoose'

const rewardSchema = new mongoose.Schema(
  {
    cardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Card', required: true, index: true },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', default: null },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    shortCode: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: ['active', 'redeemed', 'expired', 'void'], default: 'active' },
    issuedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    redeemedAt: { type: Date, default: null },
    redeemedBy: { type: String, default: '' },
    redeemedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    voidReason: { type: String, default: '' },
    reissueFromId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reward', default: null },
  },
  { timestamps: true },
)

rewardSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    cardId: this.cardId.toString(),
    batchId: this.batchId?.toString() || null,
    productId: this.productId.toString(),
    shortCode: this.shortCode,
    status: this.status,
    issuedAt: this.issuedAt,
    expiresAt: this.expiresAt,
    redeemedAt: this.redeemedAt,
    redeemedBy: this.redeemedBy,
    voidReason: this.voidReason,
    reissueFromId: this.reissueFromId?.toString() || null,
  }
}

export const Reward = mongoose.model('Reward', rewardSchema)

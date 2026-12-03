import mongoose from 'mongoose'

const deviceSchema = new mongoose.Schema(
  {
    deviceId: { type: String, required: true },
    label: { type: String, default: 'جهاز' },
    lastSeenAt: { type: Date, default: Date.now },
    current: { type: Boolean, default: false },
  },
  { _id: false },
)

const cardSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: ['active', 'suspended', 'merged'], default: 'active' },
    completedCycles: { type: Number, default: 0 },
    recoveryCodeHash: { type: String, default: null },
    recoveryCodeIssuedAt: { type: Date, default: null },
    recoveryFailedAttempts: { type: Number, default: 0 },
    recoveryLockedUntil: { type: Date, default: null },
    transferCodeHash: { type: String, default: null },
    transferCodeExpiresAt: { type: Date, default: null },
    savedMethod: { type: String, enum: [null, 'passkey', 'recovery'], default: null },
    goodwillStampsGranted: { type: Number, default: 0 },
    newDeviceBanner: { type: Boolean, default: false },
    devices: { type: [deviceSchema], default: [] },
    mergedInto: { type: mongoose.Schema.Types.ObjectId, ref: 'Card', default: null },
    // Cairo day key for which this card has already been granted its one active stamp.
    lastActiveDay: { type: String, default: null },
  },
  { timestamps: true },
)

cardSchema.methods.toPublicJSON = function toPublicJSON(currentDeviceId) {
  return {
    id: this._id.toString(),
    status: this.status,
    completedCycles: this.completedCycles,
    savedMethod: this.savedMethod,
    goodwillStampsGranted: this.goodwillStampsGranted,
    newDeviceBanner: this.newDeviceBanner,
    hasRecoveryCode: Boolean(this.recoveryCodeHash),
    devices: (this.devices || []).map((d) => ({
      id: d.deviceId,
      label: d.label,
      lastSeenAt: d.lastSeenAt,
      current: currentDeviceId ? d.deviceId === currentDeviceId : Boolean(d.current),
    })),
  }
}

export const Card = mongoose.model('Card', cardSchema)

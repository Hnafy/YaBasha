import mongoose from 'mongoose'

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'main' },
    cafeName: { type: String, default: 'يا باشا' },
    maxPendingStamps: { type: Number, default: 7 },
    greenLimit: { type: Number, default: 15 },
    yellowLimit: { type: Number, default: 25 },
  },
  { timestamps: true },
)

export const Setting = mongoose.model('Setting', settingSchema)

import mongoose from 'mongoose'

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    profit: { type: Number, required: true, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
)

productSchema.methods.toJSON = function toJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    price: this.price,
    profit: this.profit,
    active: this.active,
  }
}

export const Product = mongoose.model('Product', productSchema)

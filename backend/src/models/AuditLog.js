import mongoose from 'mongoose'

const auditLogSchema = new mongoose.Schema(
  {
    user: { type: String, required: true },
    action: { type: String, required: true },
    target: { type: String, default: '' },
    meta: { type: String, default: '' },
  },
  { timestamps: true },
)

auditLogSchema.methods.toJSON = function toJSON() {
  return {
    id: this._id.toString(),
    user: this.user,
    action: this.action,
    target: this.target,
    meta: this.meta,
    createdAt: this.createdAt,
  }
}

export const AuditLog = mongoose.model('AuditLog', auditLogSchema)

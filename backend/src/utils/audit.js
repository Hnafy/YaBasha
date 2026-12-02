import { AuditLog } from '../models/AuditLog.js'

export async function logAudit({ user, action, target = '', meta = '' }) {
  try {
    await AuditLog.create({ user: user || 'النظام', action, target, meta })
  } catch (err) {
    console.error('Audit log failed:', err.message)
  }
}

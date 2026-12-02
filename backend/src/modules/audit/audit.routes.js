import { Router } from 'express'
import { requireAuth, requireRole } from '../../middlewares/auth.js'
import { listAudit } from './audit.controller.js'

export const auditRouter = Router()
auditRouter.get('/', requireAuth, requireRole('owner'), listAudit)

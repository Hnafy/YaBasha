import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { requireAuth, requireRole } from '../../middlewares/auth.js'
import { clearBanner, createRecovery, createTransfer, claimTransfer, getCard, listDevices, recoverCard, revokeDevice, saveCardMethod } from './card.controller.js'
import { adminGetCard, adminListCards, freezeCardStamps, grantGoodwill, suspendCard, transferFrozen } from './card.admin.controller.js'

const recoverLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false })

export const cardRouter = Router()

cardRouter.get('/', getCard)
cardRouter.post('/recovery-code', createRecovery)
cardRouter.post('/recover', recoverLimiter, recoverCard)
cardRouter.post('/save', saveCardMethod)
cardRouter.post('/transfer', createTransfer)
cardRouter.post('/transfer/claim', recoverLimiter, claimTransfer)
cardRouter.get('/devices', listDevices)
cardRouter.delete('/devices/:id', revokeDevice)
cardRouter.post('/banner/clear', clearBanner)

cardRouter.get('/admin/list', requireAuth, requireRole('owner'), adminListCards)
cardRouter.get('/admin/:id', requireAuth, requireRole('owner'), adminGetCard)
cardRouter.post('/admin/:id/suspend', requireAuth, requireRole('owner'), suspendCard)
cardRouter.post('/admin/:id/goodwill', requireAuth, requireRole('owner'), grantGoodwill)
cardRouter.post('/admin/:id/freeze-stamps', requireAuth, requireRole('owner'), freezeCardStamps)
cardRouter.post('/admin/:id/transfer-frozen', requireAuth, requireRole('owner'), transferFrozen)

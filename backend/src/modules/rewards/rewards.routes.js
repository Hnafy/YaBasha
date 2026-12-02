import { Router } from 'express'
import { requireAuth, requireRole } from '../../middlewares/auth.js'
import { confirmRedeem, listRewards, previewReward, reissueReward, voidReward } from './rewards.controller.js'

export const rewardsRouter = Router()

rewardsRouter.get('/preview', requireAuth, requireRole('owner', 'cashier'), previewReward)
rewardsRouter.post('/confirm', requireAuth, requireRole('owner', 'cashier'), confirmRedeem)
rewardsRouter.get('/', requireAuth, requireRole('owner'), listRewards)
rewardsRouter.post('/:id/void', requireAuth, requireRole('owner'), voidReward)
rewardsRouter.post('/:id/reissue', requireAuth, requireRole('owner'), reissueReward)

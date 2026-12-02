import { Router } from 'express'
import { requireAuth, requireRole } from '../../middlewares/auth.js'
import { getSummary } from './reports.controller.js'

export const reportsRouter = Router()
reportsRouter.get('/summary', requireAuth, requireRole('owner'), getSummary)

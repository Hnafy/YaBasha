import { Router } from 'express'
import { requireAuth, requireRole } from '../../middlewares/auth.js'
import { getSettings, updateSettings } from './settings.controller.js'

export const settingsRouter = Router()

settingsRouter.get('/', requireAuth, getSettings)
settingsRouter.patch('/', requireAuth, requireRole('owner'), updateSettings)

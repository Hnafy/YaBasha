import { Router } from 'express'
import { changePassword, login, logout, me } from './auth.controller.js'
import { attachUser, requireAuth } from '../../middlewares/auth.js'

export const authRouter = Router()

authRouter.post('/login', login)
authRouter.post('/logout', logout)
authRouter.get('/me', attachUser, me)
authRouter.post('/change-password', requireAuth, changePassword)

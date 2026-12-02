import { Router } from 'express'
import { requireAuth, requireRole } from '../../middlewares/auth.js'
import { createCashier, listUsers, toggleUser, updateUser } from './users.controller.js'

export const usersRouter = Router()

usersRouter.use(requireAuth, requireRole('owner'))
usersRouter.get('/', listUsers)
usersRouter.post('/', createCashier)
usersRouter.patch('/:id', updateUser)
usersRouter.post('/:id/toggle', toggleUser)

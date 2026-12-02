import { Router } from 'express'
import { scanCode } from './scan.controller.js'

export const scanRouter = Router()

scanRouter.post('/', scanCode)

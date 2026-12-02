import { Router } from 'express'
import { requireAuth, requireRole } from '../../middlewares/auth.js'
import { createProduct, listProducts, updateProduct } from './products.controller.js'

export const productsRouter = Router()

productsRouter.get('/', requireAuth, listProducts)
productsRouter.post('/', requireAuth, requireRole('owner'), createProduct)
productsRouter.patch('/:id', requireAuth, requireRole('owner'), updateProduct)

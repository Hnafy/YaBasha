import { Router } from 'express'
import { requireAuth, requireRole } from '../../middlewares/auth.js'
import { createBatch, deleteBatch, duplicateBatch, getBatch, getBatchCodes, listBatches, updateBatch, updateBatchStatus } from './batches.controller.js'

export const batchesRouter = Router()

batchesRouter.use(requireAuth, requireRole('owner'))
batchesRouter.get('/', listBatches)
batchesRouter.post('/', createBatch)
batchesRouter.get('/:id', getBatch)
batchesRouter.get('/:id/codes', getBatchCodes)
batchesRouter.patch('/:id', updateBatch)
batchesRouter.post('/:id/status', updateBatchStatus)
batchesRouter.post('/:id/duplicate', duplicateBatch)
batchesRouter.delete('/:id', deleteBatch)

import cron from 'node-cron'
import { Stamp } from '../models/Stamp.js'
import { Card } from '../models/Card.js'
import { Batch } from '../models/Batch.js'
import { pendingStampActivationFilter } from '../utils/time.js'
import { maybeIssueReward } from '../modules/scan/scan.controller.js'

export async function activatePendingStamps() {
  const filter = pendingStampActivationFilter()
  const pending = await Stamp.find(filter).select('cardId batchId').lean()
  if (!pending.length) return { activated: 0, cards: 0 }

  const now = new Date()
  const result = await Stamp.updateMany(filter, { $set: { status: 'active', activatedAt: now } })
  const activated = result.modifiedCount || 0
  if (!activated) return { activated: 0, cards: 0 }

  const pairs = new Map()
  for (const s of pending) {
    const key = `${s.cardId}:${s.batchId || 'none'}`
    if (!pairs.has(key)) pairs.set(key, { cardId: s.cardId, batchId: s.batchId })
  }

  for (const { cardId, batchId } of pairs.values()) {
    if (!batchId) continue
    // eslint-disable-next-line no-await-in-loop
    const [card, batch] = await Promise.all([Card.findById(cardId), Batch.findById(batchId)])
    if (!card || !batch) continue
    // eslint-disable-next-line no-await-in-loop
    await maybeIssueReward({ card, batch })
  }

  return { activated, cards: pairs.size }
}

export function startPendingStampActivationJob() {
  const run = async () => {
    try {
      await activatePendingStamps()
    } catch (err) {
      console.error('Pending stamp activation job failed', err)
    }
  }

  // Activate right after 12:00 AM Cairo, with periodic backup.
  cron.schedule('1 0 * * *', run, { timezone: 'Africa/Cairo' })
  cron.schedule('*/5 * * * *', run, { timezone: 'Africa/Cairo' })
}

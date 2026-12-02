import { app } from './app.js'
import { connectDb } from './config/db.js'
import { env } from './config/env.js'
import { startPendingStampActivationJob } from './jobs/activatePendingStamps.js'

async function start() {
  await connectDb()
  startPendingStampActivationJob()
  app.listen(env.port, () => {
    console.log(`YaBasha backend listening on http://localhost:${env.port}`)
  })
}

start().catch((err) => {
  console.error('Failed to start server', err)
  process.exit(1)
})

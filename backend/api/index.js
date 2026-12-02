import { app } from '../src/app.js'
import { connectDb } from '../src/config/db.js'

let connectionPromise

function ensureDb() {
  if (!connectionPromise) {
    connectionPromise = connectDb().catch((error) => {
      connectionPromise = null
      throw error
    })
  }
  return connectionPromise
}

export default async function handler(req, res) {
  await ensureDb()
  return app(req, res)
}

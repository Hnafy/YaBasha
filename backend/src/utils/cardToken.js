import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { env } from '../config/env.js'
import { Card } from '../models/Card.js'

const CARD_COOKIE = 'yabasha_card'

export function getCardCookieName() {
  return CARD_COOKIE
}

export function createCardToken() {
  return crypto.randomBytes(24).toString('hex')
}

export function createDeviceId() {
  return crypto.randomBytes(10).toString('hex')
}

export function createShortRewardCode() {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
  let out = ''
  for (let i = 0; i < 6; i += 1) out += alphabet[Math.floor(Math.random() * alphabet.length)]
  return out
}

export function createRecoveryCode() {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
  let out = ''
  for (let i = 0; i < 12; i += 1) out += alphabet[Math.floor(Math.random() * alphabet.length)]
  return out
}

export function createTransferCode() {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
  let out = ''
  for (let i = 0; i < 16; i += 1) out += alphabet[Math.floor(Math.random() * alphabet.length)]
  return out
}

export async function hashRecoveryCode(code) {
  return bcrypt.hash(String(code).replace(/[^0-9A-Z]/gi, '').toUpperCase(), 10)
}

export async function compareRecoveryCode(code, hash) {
  if (!hash) return false
  return bcrypt.compare(String(code).replace(/[^0-9A-Z]/gi, '').toUpperCase(), hash)
}

export function setCardCookie(res, token) {
  res.cookie(CARD_COOKIE, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    maxAge: 365 * 24 * 60 * 60 * 1000,
    path: '/',
  })
}

export function getCardToken(req) {
  return req.cookies?.[CARD_COOKIE] || req.header('x-card-token') || null
}

export async function getOrCreateCard(req, res) {
  let token = getCardToken(req)
  let card = token ? await Card.findOne({ token }) : null
  if (!card) {
    token = createCardToken()
    card = await Card.create({ token, devices: [] })
    setCardCookie(res, token)
  }
  return { card, token }
}

export function ensureDevice(card, deviceId, label = 'جهاز') {
  let id = deviceId
  if (!id) id = createDeviceId()
  const existing = card.devices.find((d) => d.deviceId === id)
  card.devices.forEach((d) => { d.current = false })
  if (existing) {
    existing.lastSeenAt = new Date()
    existing.current = true
    if (label) existing.label = label
  } else {
    card.devices.push({ deviceId: id, label, lastSeenAt: new Date(), current: true })
    if (card.devices.length > 1) card.newDeviceBanner = true
  }
  return id
}

import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import mongoose from 'mongoose'

// ---------------------------------------------------------------------------
// Isolated test database. env.js reads process.env before dotenv, so setting
// these values before dynamically importing the app keeps the dev DB untouched.
// ---------------------------------------------------------------------------
const DB_NAME = `yabasha_qa_${process.pid}_${Date.now()}`
process.env.NODE_ENV = 'test'
process.env.MONGODB_URI = `mongodb://127.0.0.1:27017/${DB_NAME}`
process.env.JWT_ACCESS_SECRET = 'qa-test-secret'
process.env.JWT_ACCESS_EXPIRES_IN = '1d'
process.env.CORS_ORIGINS = 'http://localhost:5173'
process.env.COOKIE_SECURE = 'false'
process.env.COOKIE_SAME_SITE = 'lax'
process.env.PORT = '0'

const { app } = await import('../src/app.js')
const { Product } = await import('../src/models/Product.js')
const { Batch } = await import('../src/models/Batch.js')
const { QrCode } = await import('../src/models/QrCode.js')
const { Card } = await import('../src/models/Card.js')
const { Stamp } = await import('../src/models/Stamp.js')
const { Reward } = await import('../src/models/Reward.js')
const { Setting } = await import('../src/models/Setting.js')
const { User } = await import('../src/models/User.js')
const { AuditLog } = await import('../src/models/AuditLog.js')
const { signAccessToken } = await import('../src/utils/tokens.js')
const { dayKey, pendingStampActivationFilter } = await import('../src/utils/time.js')
const { activatePendingStamps } = await import('../src/jobs/activatePendingStamps.js')

// Cairo is UTC+2 in winter and UTC+3 during DST.
const DAY1_EVENING = '2026-12-03T22:00:00+02:00' // Cairo business day 2026-12-03
const DAY1_LATE = '2026-12-03T23:59:30+02:00'
const DAY2_EARLY = '2026-12-04T00:00:30+02:00' // one second after Cairo midnight

let server
let baseUrl
let fixture

function clock(t, iso) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(iso).getTime() })
}
function advance(t, iso) {
  t.mock.timers.setTime(new Date(iso).getTime())
}

async function clearDatabase() {
  await Promise.all([
    Stamp.deleteMany({}),
    Reward.deleteMany({}),
    QrCode.deleteMany({}),
    Batch.deleteMany({}),
    Product.deleteMany({}),
    Card.deleteMany({}),
    Setting.deleteMany({}),
    User.deleteMany({}),
    AuditLog.deleteMany({}),
  ])
}

async function seedFixture({ requiredStamps = 10 } = {}) {
  await clearDatabase()
  const sourceProduct = await Product.create({ name: 'Source', price: 10, profit: 2 })
  const rewardProduct = await Product.create({ name: 'Reward', price: 20, profit: 0 })
  const batch = await Batch.create({
    name: 'QA batch',
    code: `BATCH-${randomUUID().slice(0, 8)}`,
    sourceProductId: sourceProduct._id,
    rewardProductId: rewardProduct._id,
    requiredStamps,
    quantity: 1000,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    status: 'active',
  })
  await Setting.create({ key: 'main', maxPendingStamps: 50 })
  fixture = { sourceProduct, rewardProduct, batch }
  return fixture
}

async function createCard() {
  return Card.create({ token: `card-${randomUUID()}` })
}

async function createQr(overrides = {}) {
  return QrCode.create({ batchId: fixture.batch._id, code: `QR-${randomUUID()}`, ...overrides })
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = await res.json()
  return { status: res.status, body: json }
}

async function scan(card, code) {
  return request('/api/scan', {
    method: 'POST',
    headers: { 'x-card-token': card.token },
    body: { code, deviceId: `device-${randomUUID()}` },
  })
}

async function getCustomerCard(card) {
  return request('/api/card', { headers: { 'x-card-token': card.token } })
}

async function ownerBearer() {
  const user = await User.create({
    name: 'QA Owner',
    username: `owner-${randomUUID()}`,
    passwordHash: 'not-used',
    role: 'owner',
  })
  return `Bearer ${signAccessToken(user)}`
}

async function stampsOf(card) {
  return Stamp.find({ cardId: card._id }).sort({ scanAt: 1 }).lean()
}

async function countsOf(card) {
  const stamps = await stampsOf(card)
  return {
    stamps,
    total: stamps.length,
    active: stamps.filter((s) => s.status === 'active').length,
    pending: stamps.filter((s) => s.status === 'pending').length,
    consumed: stamps.filter((s) => s.status === 'consumed').length,
  }
}

async function addStamp(card, { day, status, scanAt = new Date(day), batchId } = {}) {
  return Stamp.create({
    cardId: card._id,
    batchId: batchId || fixture.batch._id,
    day,
    status,
    scanAt,
    activatedAt: status === 'active' ? scanAt : null,
  })
}

before(async () => {
  await mongoose.connect(process.env.MONGODB_URI)
  await Promise.all([
    Product.init(),
    Batch.init(),
    QrCode.init(),
    Card.init(),
    Stamp.init(),
    Reward.init(),
    Setting.init(),
    User.init(),
    AuditLog.init(),
  ])
  server = app.listen(0)
  await once(server, 'listening')
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve))
  if (mongoose.connection?.db) await mongoose.connection.db.dropDatabase()
  await mongoose.disconnect()
})

beforeEach(async () => {
  await seedFixture()
})

// ---------------------------------------------------------------------------
// Business rules
// ---------------------------------------------------------------------------
describe('daily stamp business rules', () => {
  it('A: first stamp is active and belongs to the scanning card', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    const qr = await createQr()

    const res = await scan(card, qr.code)

    assert.equal(res.status, 200)
    assert.equal(res.body.success, true)
    assert.equal(res.body.data.stampStatus, 'active')
    assert.equal(res.body.data.cardId, card._id.toString())

    const counts = await countsOf(card)
    assert.equal(counts.total, 1)
    assert.equal(counts.active, 1)
    assert.equal(counts.pending, 0)
    assert.equal(counts.stamps[0].cardId.toString(), card._id.toString())
    assert.equal(counts.stamps[0].day, '2026-12-03')
    assert.ok(counts.stamps[0].activatedAt)
  })

  it('B: second order on the same day is pending while the first stays active', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    const firstQr = await createQr()
    const secondQr = await createQr()

    const first = await scan(card, firstQr.code)
    const second = await scan(card, secondQr.code)

    assert.equal(first.body.data.stampStatus, 'active')
    assert.equal(second.body.data.stampStatus, 'pending')

    const counts = await countsOf(card)
    assert.equal(counts.total, 2)
    assert.equal(counts.active, 1)
    assert.equal(counts.pending, 1)
    assert.equal(counts.stamps[0].status, 'active')
    assert.equal(counts.stamps[1].status, 'pending')
    assert.equal(counts.stamps[1].activatedAt, null)
  })

  it('C: a new customer gets an active stamp even if another customer has pending stamps', async (t) => {
    clock(t, DAY1_EVENING)
    const cardA = await createCard()
    const cardB = await createCard()

    await scan(cardA, (await createQr()).code)
    await scan(cardA, (await createQr()).code)
    const firstB = await scan(cardB, (await createQr()).code)

    assert.equal(firstB.body.data.stampStatus, 'active')

    const a = await countsOf(cardA)
    const b = await countsOf(cardB)
    assert.deepEqual({ active: a.active, pending: a.pending }, { active: 1, pending: 1 })
    assert.deepEqual({ active: b.active, pending: b.pending }, { active: 1, pending: 0 })
    assert.ok(b.stamps.every((s) => s.cardId.toString() === cardB._id.toString()))
    assert.ok(a.stamps.every((s) => s.cardId.toString() === cardA._id.toString()))
  })

  it('treats a scan after Cairo midnight as the first scan of the new calendar day', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    await scan(card, (await createQr()).code)

    advance(t, DAY2_EARLY)
    const afterMidnight = await scan(card, (await createQr()).code)

    assert.equal(afterMidnight.body.data.stampStatus, 'active')
    assert.equal(afterMidnight.body.data.day, '2026-12-04')

    const counts = await countsOf(card)
    assert.equal(counts.active, 2)
    assert.equal(counts.pending, 0)
    assert.deepEqual(counts.stamps.map((s) => s.day), ['2026-12-03', '2026-12-04'])
  })

  it('keeps 04:59 and 05:00 on the same Cairo date in the same loyalty day', async (t) => {
    clock(t, '2026-12-04T04:59:59+02:00')
    const card = await createCard()
    const beforeFive = await scan(card, (await createQr()).code)

    advance(t, '2026-12-04T05:00:00+02:00')
    const afterFive = await scan(card, (await createQr()).code)

    assert.equal(beforeFive.body.data.day, '2026-12-04')
    assert.equal(afterFive.body.data.day, '2026-12-04')
    assert.equal(beforeFive.body.data.stampStatus, 'active')
    assert.equal(afterFive.body.data.stampStatus, 'pending')
  })

  it('enforces maxPendingStamps without consuming the rejected QR', async (t) => {
    clock(t, DAY1_EVENING)
    await Setting.updateOne({ key: 'main' }, { $set: { maxPendingStamps: 1 } })
    const card = await createCard()

    await scan(card, (await createQr()).code)
    await scan(card, (await createQr()).code)
    const rejectedQr = await createQr()
    const rejected = await scan(card, rejectedQr.code)

    assert.equal(rejected.body.data.status, 'limit')
    assert.equal((await countsOf(card)).total, 2)
    const storedQr = await QrCode.findById(rejectedQr._id).lean()
    assert.equal(storedQr.status, 'unused')
  })

  it('does not create a stamp for a void QR', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    const qr = await createQr({ status: 'void' })

    const res = await scan(card, qr.code)

    assert.equal(res.body.data.status, 'expired')
    assert.equal((await countsOf(card)).total, 0)
    assert.equal((await QrCode.findById(qr._id).lean()).status, 'void')
  })
})

// ---------------------------------------------------------------------------
// Midnight activation
// ---------------------------------------------------------------------------
describe('pending stamp activation', () => {
  it('activates multiple pending stamps after Cairo midnight', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    for (let i = 0; i < 3; i += 1) await scan(card, (await createQr()).code)
    assert.deepEqual(
      { active: (await countsOf(card)).active, pending: (await countsOf(card)).pending },
      { active: 1, pending: 2 },
    )

    advance(t, DAY2_EARLY)
    const result = await activatePendingStamps()

    assert.equal(result.activated, 2)
    const counts = await countsOf(card)
    assert.equal(counts.total, 3)
    assert.equal(counts.active, 3)
    assert.equal(counts.pending, 0)
    assert.ok(counts.stamps.every((s) => s.activatedAt))
  })

  it('is idempotent when run repeatedly', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    await scan(card, (await createQr()).code)
    await scan(card, (await createQr()).code)

    advance(t, DAY2_EARLY)
    const first = await activatePendingStamps()
    const second = await activatePendingStamps()
    const third = await activatePendingStamps()

    assert.equal(first.activated, 1)
    assert.equal(second.activated, 0)
    assert.equal(third.activated, 0)
    const counts = await countsOf(card)
    assert.equal(counts.total, 2)
    assert.equal(counts.active, 2)
    assert.equal(counts.pending, 0)
  })

  it('activates each customer independently without touching other cards', async (t) => {
    clock(t, DAY1_EVENING)
    const cardA = await createCard()
    const cardB = await createCard()
    const cardC = await createCard()

    // A: 1 active + 2 pending, B: 1 active + 3 pending, C: 1 active only.
    for (let i = 0; i < 3; i += 1) await scan(cardA, (await createQr()).code)
    for (let i = 0; i < 4; i += 1) await scan(cardB, (await createQr()).code)
    await scan(cardC, (await createQr()).code)
    const cBefore = await countsOf(cardC)

    advance(t, DAY2_EARLY)
    const result = await activatePendingStamps()

    assert.equal(result.activated, 5)
    assert.equal(result.cards, 2)
    assert.deepEqual(
      { active: (await countsOf(cardA)).active, pending: (await countsOf(cardA)).pending },
      { active: 3, pending: 0 },
    )
    assert.deepEqual(
      { active: (await countsOf(cardB)).active, pending: (await countsOf(cardB)).pending },
      { active: 4, pending: 0 },
    )
    const cAfter = await countsOf(cardC)
    assert.deepEqual(
      { active: cAfter.active, pending: cAfter.pending },
      { active: cBefore.active, pending: cBefore.pending },
    )
    assert.equal(cAfter.stamps[0].activatedAt.toString(), cBefore.stamps[0].activatedAt.toString())
  })

  it('catches up after a missed activation run (late job)', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    await scan(card, (await createQr()).code)
    await scan(card, (await createQr()).code)

    // Job did not run at midnight; it runs two days later.
    advance(t, '2026-12-05T10:00:00+02:00')
    const result = await activatePendingStamps()

    assert.equal(result.activated, 1)
    const counts = await countsOf(card)
    assert.equal(counts.active, 2)
    assert.equal(counts.pending, 0)
  })

  it('does not activate pending stamps before the next Cairo midnight', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    await addStamp(card, { day: '2026-12-04', status: 'pending', scanAt: new Date(DAY2_EARLY) })

    advance(t, '2026-12-04T01:00:00+02:00')
    const sameDay = await activatePendingStamps()
    assert.equal(sameDay.activated, 0)

    advance(t, '2026-12-05T00:00:30+02:00')
    const nextDay = await activatePendingStamps()
    assert.equal(nextDay.activated, 1)
    assert.equal((await countsOf(card)).active, 1)
  })

  it('never activates void, consumed or active stamps', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    const voidStamp = await addStamp(card, { day: '2026-12-03', status: 'pending' })
    voidStamp.status = 'void'
    await voidStamp.save()
    await addStamp(card, { day: '2026-12-03', status: 'consumed', scanAt: new Date('2026-12-03T10:00:00+02:00') })
    await addStamp(card, { day: '2026-12-03', status: 'active', scanAt: new Date('2026-12-03T11:00:00+02:00') })
    const pending = await addStamp(card, { day: '2026-12-03', status: 'pending', scanAt: new Date('2026-12-03T12:00:00+02:00') })

    advance(t, DAY2_EARLY)
    const result = await activatePendingStamps()

    assert.equal(result.activated, 1)
    const counts = await countsOf(card)
    assert.equal(counts.total, 4)
    assert.equal(counts.active, 2)
    assert.equal(counts.pending, 0)
    assert.equal(counts.consumed, 1)
    assert.equal(counts.stamps.find((s) => s._id.toString() === pending._id.toString()).status, 'active')
  })

  it('keeps a stamp pending through repeated scans on its own day', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    const pendingStamp = await addStamp(card, { day: '2026-12-03', status: 'pending' })

    advance(t, '2026-12-03T23:59:59+02:00')
    const beforeMidnight = await activatePendingStamps()
    assert.equal(beforeMidnight.activated, 0)
    assert.equal((await Stamp.findById(pendingStamp._id).lean()).status, 'pending')

    advance(t, DAY2_EARLY)
    const afterMidnight = await activatePendingStamps()
    assert.equal(afterMidnight.activated, 1)
    assert.equal((await Stamp.findById(pendingStamp._id).lean()).status, 'active')
  })

  it('activates pending stamps when a customer opens their card after a missed job', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    await scan(card, (await createQr()).code)
    await scan(card, (await createQr()).code)

    advance(t, '2026-12-05T10:00:00+02:00')
    const res = await getCustomerCard(card)

    assert.equal(res.status, 200)
    const counts = await countsOf(card)
    assert.equal(counts.active, 2)
    assert.equal(counts.pending, 0)
  })
})

// ---------------------------------------------------------------------------
// Customer isolation on read/admin paths
// ---------------------------------------------------------------------------
describe('customer isolation', () => {
  it('admin card detail activates only the requested card', async (t) => {
    clock(t, DAY1_EVENING)
    const cardA = await createCard()
    const cardB = await createCard()
    await addStamp(cardA, { day: '2026-12-03', status: 'pending' })
    await addStamp(cardB, { day: '2026-12-03', status: 'pending' })
    const auth = await ownerBearer()

    advance(t, DAY2_EARLY)
    const res = await request(`/api/card/admin/${cardA._id}`, { headers: { authorization: auth } })

    assert.equal(res.status, 200)
    assert.deepEqual(
      { active: (await countsOf(cardA)).active, pending: (await countsOf(cardA)).pending },
      { active: 1, pending: 0 },
    )
    assert.deepEqual(
      { active: (await countsOf(cardB)).active, pending: (await countsOf(cardB)).pending },
      { active: 0, pending: 1 },
    )
  })

  it('opening a customer card activates only that customer', async (t) => {
    clock(t, DAY1_EVENING)
    const cardA = await createCard()
    const cardB = await createCard()
    await addStamp(cardA, { day: '2026-12-03', status: 'pending' })
    await addStamp(cardB, { day: '2026-12-03', status: 'pending' })

    advance(t, DAY2_EARLY)
    await getCustomerCard(cardA)

    assert.deepEqual(
      { active: (await countsOf(cardA)).active, pending: (await countsOf(cardA)).pending },
      { active: 1, pending: 0 },
    )
    assert.deepEqual(
      { active: (await countsOf(cardB)).active, pending: (await countsOf(cardB)).pending },
      { active: 0, pending: 1 },
    )
  })

  it('admin cards list issues rewards when it activates eligible stamps', async (t) => {
    await seedFixture({ requiredStamps: 3 })
    clock(t, DAY1_EVENING)
    const cardA = await createCard()
    const cardB = await createCard()

    // A already has one active and two pending stamps from 2026-12-03.
    await addStamp(cardA, { day: '2026-12-03', status: 'active', scanAt: new Date('2026-12-03T10:00:00+02:00') })
    await addStamp(cardA, { day: '2026-12-03', status: 'pending', scanAt: new Date('2026-12-03T11:00:00+02:00') })
    await addStamp(cardA, { day: '2026-12-03', status: 'pending', scanAt: new Date('2026-12-03T12:00:00+02:00') })
    // B has a pending stamp from the current day and must stay pending.
    await addStamp(cardB, { day: '2026-12-04', status: 'pending', scanAt: new Date('2026-12-04T00:10:00+02:00') })
    const auth = await ownerBearer()

    advance(t, DAY2_EARLY)
    const res = await request('/api/card/admin/list', { headers: { authorization: auth } })

    assert.equal(res.status, 200)
    const a = await countsOf(cardA)
    assert.equal(a.active, 0)
    assert.equal(a.pending, 0)
    assert.equal(a.consumed, 3)
    assert.equal(await Reward.countDocuments({ cardId: cardA._id }), 1)

    const b = await countsOf(cardB)
    assert.equal(b.active, 0)
    assert.equal(b.pending, 1)
    assert.equal(await Reward.countDocuments({ cardId: cardB._id }), 0)
  })
})

// ---------------------------------------------------------------------------
// Admin cards page: listing, search, freeze and restore
// ---------------------------------------------------------------------------
describe('admin cards page', () => {
  it('lists only cards that have at least one stamp and shows a first scan immediately', async (t) => {
    clock(t, DAY1_EVENING)
    const stamped = await createCard()
    const empty = await createCard()
    const qr = await createQr()

    const scanRes = await scan(stamped, qr.code)
    assert.equal(scanRes.body.data.stampStatus, 'active')
    const auth = await ownerBearer()
    const res = await request('/api/card/admin/list', { headers: { authorization: auth } })

    assert.equal(res.status, 200)
    const ids = res.body.data.cards.map((entry) => entry.card.id)
    assert.deepEqual(ids, [stamped._id.toString()])
    assert.equal(ids.includes(empty._id.toString()), false)

    const entry = res.body.data.cards[0]
    assert.equal(entry.stamps.length, 1)
    assert.equal(entry.stamps[0].status, 'active')
    assert.equal(entry.stamps[0].code, qr.code)
  })

  it('returns every stamped card even beyond the old 50-card limit', async (t) => {
    clock(t, DAY1_EVENING)
    const cards = await Card.insertMany(
      Array.from({ length: 55 }, (_, index) => ({ token: `card-bulk-${index}-${randomUUID()}` })),
    )
    await Stamp.insertMany(cards.map((card, index) => ({
      cardId: card._id,
      batchId: fixture.batch._id,
      code: `BULK-${index}`,
      day: '2026-12-03',
      status: 'active',
      scanAt: new Date('2026-12-03T10:00:00+02:00'),
      activatedAt: new Date('2026-12-03T10:00:00+02:00'),
    })))
    const auth = await ownerBearer()

    const res = await request('/api/card/admin/list', { headers: { authorization: auth } })

    assert.equal(res.status, 200)
    assert.equal(res.body.data.cards.length, 55)
  })

  it('searches stamped cards by card id, QR code and reward code', async (t) => {
    clock(t, DAY1_EVENING)
    const cardA = await createCard()
    const cardB = await createCard()
    const qrA = await createQr()
    await scan(cardA, qrA.code)
    await scan(cardB, (await createQr()).code)
    await Reward.create({
      cardId: cardB._id,
      batchId: fixture.batch._id,
      productId: fixture.rewardProduct._id,
      shortCode: 'REWARD-QA-42',
      status: 'active',
      issuedAt: new Date(),
      expiresAt: new Date(Date.now() + 86400000),
    })
    const auth = await ownerBearer()

    for (const [query, expected] of [
      [cardA._id.toString(), cardA._id.toString()],
      [qrA.code, cardA._id.toString()],
      ['REWARD-QA-42', cardB._id.toString()],
    ]) {
      // eslint-disable-next-line no-await-in-loop
      const res = await request(`/api/card/admin/list?q=${encodeURIComponent(query)}`, { headers: { authorization: auth } })
      // eslint-disable-next-line no-await-in-loop
      assert.equal(res.status, 200)
      assert.deepEqual(res.body.data.cards.map((entry) => entry.card.id), [expected])
    }
  })

  it('freezes active stamps only and restores them via transfer-frozen', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    const other = await createCard()
    const active = await addStamp(card, { day: '2026-12-03', status: 'active' })
    const pending = await addStamp(card, { day: '2026-12-03', status: 'pending', scanAt: new Date('2026-12-03T11:00:00+02:00') })
    const consumed = await addStamp(card, { day: '2026-12-03', status: 'consumed', scanAt: new Date('2026-12-03T12:00:00+02:00') })
    const otherActive = await addStamp(other, { day: '2026-12-03', status: 'active' })
    const auth = await ownerBearer()

    const freeze = await request(`/api/card/admin/${card._id}/freeze-stamps`, { method: 'POST', headers: { authorization: auth } })

    assert.equal(freeze.status, 200)
    assert.equal(freeze.body.data.frozen, 1)
    assert.equal((await Stamp.findById(active._id).lean()).status, 'frozen')
    assert.equal((await Stamp.findById(pending._id).lean()).status, 'pending')
    assert.equal((await Stamp.findById(consumed._id).lean()).status, 'consumed')
    assert.equal((await Stamp.findById(otherActive._id).lean()).status, 'active')

    const transfer = await request(`/api/card/admin/${card._id}/transfer-frozen`, { method: 'POST', headers: { authorization: auth } })

    assert.equal(transfer.status, 200)
    assert.equal(transfer.body.data.moved, 1)
    assert.equal((await Stamp.findById(active._id).lean()).status, 'active')
  })
})

// ---------------------------------------------------------------------------
// Concurrency, duplicate requests and idempotency under parallel execution
// ---------------------------------------------------------------------------
describe('concurrency and duplicate protection', () => {
  it('simultaneous scans on the same card produce one active and one pending stamp', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    const qr1 = await createQr()
    const qr2 = await createQr()

    const [r1, r2] = await Promise.all([scan(card, qr1.code), scan(card, qr2.code)])
    assert.equal(r1.status, 200)
    assert.equal(r2.status, 200)

    const counts = await countsOf(card)
    assert.equal(counts.total, 2)
    assert.equal(counts.active, 1)
    assert.equal(counts.pending, 1)
  })

  it('many simultaneous scans of the same card still yield exactly one active stamp', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    const qrs = await Promise.all(Array.from({ length: 6 }, () => createQr()))

    const results = await Promise.all(qrs.map((qr) => scan(card, qr.code)))

    assert.ok(results.every((r) => r.status === 200 && r.body.success))
    const counts = await countsOf(card)
    assert.equal(counts.total, 6)
    assert.equal(counts.active, 1)
    assert.equal(counts.pending, 5)
  })

  it('simultaneous customers each keep their own active/pending balance', async (t) => {
    clock(t, DAY1_EVENING)
    const cardA = await createCard()
    const cardB = await createCard()

    const [a1, a2, b1, b2] = await Promise.all([
      createQr().then((qr) => scan(cardA, qr.code)),
      createQr().then((qr) => scan(cardA, qr.code)),
      createQr().then((qr) => scan(cardB, qr.code)),
      createQr().then((qr) => scan(cardB, qr.code)),
    ])
    assert.ok([a1, a2, b1, b2].every((r) => r.status === 200))

    for (const card of [cardA, cardB]) {
      const counts = await countsOf(card)
      assert.equal(counts.total, 2)
      assert.equal(counts.active, 1)
      assert.equal(counts.pending, 1)
      assert.ok(counts.stamps.every((s) => s.cardId.toString() === card._id.toString()))
    }
  })

  it('duplicate concurrent scans of the same QR create a single stamp', async (t) => {
    clock(t, DAY1_EVENING)
    const card = await createCard()
    const qr = await createQr()

    const [r1, r2] = await Promise.all([scan(card, qr.code), scan(card, qr.code)])

    assert.equal(r1.status, 200)
    assert.equal(r2.status, 200)
    const statuses = [r1.body.data.status, r2.body.data.status].sort()
    assert.deepEqual(statuses, ['success', 'used'])
    assert.equal((await countsOf(card)).total, 1)
    assert.equal((await QrCode.findById(qr._id).lean()).status, 'used')
    assert.equal((await Batch.findById(fixture.batch._id).lean()).used, 1)
  })

  it('two new customers scanning simultaneously both succeed even while settings bootstrap', async (t) => {
    await Setting.deleteMany({})
    clock(t, DAY1_EVENING)
    const cardA = await createCard()
    const cardB = await createCard()
    const qrA = await createQr()
    const qrB = await createQr()

    const [a, b] = await Promise.all([scan(cardA, qrA.code), scan(cardB, qrB.code)])

    assert.equal(a.status, 200)
    assert.equal(b.status, 200)
    assert.equal(a.body.success, true)
    assert.equal(b.body.success, true)
    assert.equal(a.body.data.stampStatus, 'active')
    assert.equal(b.body.data.stampStatus, 'active')
    assert.equal(await Setting.countDocuments({ key: 'main' }), 1)
  })

  it('concurrent activation runs do not activate twice or issue duplicate rewards', async (t) => {
    await seedFixture({ requiredStamps: 3 })
    clock(t, DAY1_EVENING)
    const card = await createCard()
    await addStamp(card, { day: '2026-12-03', status: 'active', scanAt: new Date('2026-12-03T10:00:00+02:00') })
    await addStamp(card, { day: '2026-12-03', status: 'pending', scanAt: new Date('2026-12-03T11:00:00+02:00') })
    await addStamp(card, { day: '2026-12-03', status: 'pending', scanAt: new Date('2026-12-03T12:00:00+02:00') })

    advance(t, DAY2_EARLY)
    const [first, second] = await Promise.all([activatePendingStamps(), activatePendingStamps()])

    assert.equal(first.activated + second.activated, 2)
    const counts = await countsOf(card)
    assert.equal(counts.total, 3)
    assert.equal(counts.active, 0)
    assert.equal(counts.pending, 0)
    assert.equal(counts.consumed, 3)
    assert.equal(await Reward.countDocuments({ cardId: card._id }), 1)
  })
})

// ---------------------------------------------------------------------------
// Date / timezone helpers
// ---------------------------------------------------------------------------
describe('Cairo timezone date handling', () => {
  it('uses the Cairo calendar day, including the midnight boundary', () => {
    assert.equal(dayKey(new Date('2026-12-03T21:59:59.000Z')), '2026-12-03') // 23:59:59 Cairo
    assert.equal(dayKey(new Date('2026-12-03T22:00:00.000Z')), '2026-12-04') // 00:00:00 Cairo
    assert.equal(dayKey(new Date('2026-12-04T02:00:00.000Z')), '2026-12-04') // 04:00 Cairo
  })

  it('handles Cairo DST (UTC+3) correctly', () => {
    assert.equal(dayKey(new Date('2026-07-01T21:30:00.000Z')), '2026-07-02') // 00:30 Cairo (UTC+3)
    assert.equal(dayKey(new Date('2026-07-01T20:59:59.000Z')), '2026-07-01') // 23:59:59 Cairo
  })

  it('builds an activation filter scoped to earlier Cairo days', () => {
    const filter = pendingStampActivationFilter(new Date(DAY2_EARLY))
    assert.deepEqual(filter, { status: 'pending', day: { $lt: '2026-12-04' } })
  })
})

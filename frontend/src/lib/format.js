const arabicNumberFormat = new Intl.NumberFormat('ar-EG-u-nu-latn')

export function formatNumber(value) {
  return arabicNumberFormat.format(Number(value || 0))
}

export function money(value, suffix = 'ج') {
  return `${formatNumber(value)} ${suffix}`
}

export function percent(value) {
  return `${formatNumber(Math.round(Number(value || 0)))}%`
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || 0))
}

export function pad(value) {
  return String(value).padStart(2, '0')
}

function cairoParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (type) => parts.find((part) => part.type === type)?.value
  let day = Number(get('day'))
  if (Number(get('hour')) < 5) {
    day -= 1
  }
  const anchor = new Date(Date.UTC(Number(get('year')), Number(get('month')) - 1, day))
  return anchor.toISOString().slice(0, 10)
}

export function dayKey(date = new Date()) {
  return cairoParts(date)
}

export function shiftDay(key, amount) {
  const date = new Date(`${key}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

export function daysBetween(from, to) {
  const a = new Date(`${from}T00:00:00Z`).getTime()
  const b = new Date(`${to}T00:00:00Z`).getTime()
  return Math.round((b - a) / 86400000)
}

export function relativeDay(key) {
  const diff = daysBetween(dayKey(), key)
  if (diff === 0) return 'النهاردة'
  if (diff === 1) return 'بكرة'
  if (diff === 2) return 'بعد بكرة'
  return formatDate(key)
}

export function formatDate(value, withTime = false) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const formatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Cairo',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {}),
  })
  return formatter.format(date)
}

export function formatClock(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Cairo',
    hourCycle: 'h23',
  }).format(new Date(value))
}

export function remainingDays(expiresAt) {
  const diff = new Date(expiresAt).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / 86400000))
}

export function maskCode(code, keep = 3) {
  const text = String(code || '')
  if (text.length <= keep * 2) return text
  return `${text.slice(0, keep)}••${text.slice(-keep)}`
}

export function randomCode(length = 6) {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
  const values = new Uint32Array(length)
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(values)
  } else {
    for (let i = 0; i < length; i += 1) values[i] = Math.floor(Math.random() * alphabet.length)
  }
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join('')
}

export function formatRecoveryCode(code) {
  const clean = String(code || '').replace(/[^0-9A-Z]/gi, '').slice(0, 12).toUpperCase()
  return clean.match(/.{1,4}/g)?.join('-') || ''
}

export function calculateCampaign({
  earningProducts = [],
  rewardProduct,
  stamps = 10,
  targetRate = 15,
  redemptionRate = 60,
  issuedStamps = 0,
}) {
  const totalShare = earningProducts.reduce((sum, item) => sum + Number(item.share || 0), 0) || 1
  const avgProfit = earningProducts.reduce(
    (sum, item) => sum + (Number(item.profit || 0) * Number(item.share || 0)) / totalShare,
    0,
  )
  const rewardCost = Math.max(0, Number(rewardProduct?.price || 0) - Number(rewardProduct?.profit || 0))
  const suggested = Math.max(1, Math.ceil(rewardCost / ((avgProfit * clamp(targetRate, 1, 100)) / 100 || 1)))
  const count = Math.max(1, Number(stamps) || 1)
  const actualRate = rewardCost / (count * avgProfit || 1)
  const netProfit = count * avgProfit - rewardCost
  const expectedCost = (issuedStamps / count) * (clamp(redemptionRate, 0, 100) / 100) * rewardCost
  const worstCost = (issuedStamps / count) * rewardCost

  return {
    avgProfit,
    rewardCost,
    suggested,
    actualRate,
    netProfit,
    expectedCost,
    worstCost,
    totalShare,
  }
}

export function calculateBatchProfit({
  sourceProduct,
  rewardProduct,
  stamps = 10,
  targetRate = 15,
  redemptionRate = 60,
  quantity = 0,
  scanRate = 70,
}) {
  const sourceProfit = Math.max(0, Number(sourceProduct?.profit || 0))
  const rewardCost = Math.max(0, Number(rewardProduct?.price || 0) - Number(rewardProduct?.profit || 0))
  const count = Math.max(1, Number(stamps) || 1)
  const expectedScans = Math.max(0, Number(quantity || 0)) * (clamp(scanRate, 0, 100) / 100)
  const expectedRewards = (expectedScans / count) * (clamp(redemptionRate, 0, 100) / 100)
  const totalSourceProfit = Math.max(0, Number(quantity || 0)) * sourceProfit
  const expectedRewardCost = expectedRewards * rewardCost
  const worstRewardCost = (expectedScans / count) * rewardCost
  const actualRate = rewardCost / (count * sourceProfit || 1)
  const suggested = Math.max(1, Math.ceil(rewardCost / ((sourceProfit * clamp(targetRate, 1, 100)) / 100 || 1)))
  const netProfit = totalSourceProfit - expectedRewardCost

  return {
    sourceProfit,
    rewardCost,
    count,
    expectedScans,
    expectedRewards,
    totalSourceProfit,
    expectedRewardCost,
    worstRewardCost,
    actualRate,
    suggested,
    netProfit,
  }
}

export function gaugeColor(rate, limits) {
  if (rate * 100 <= limits.green) return 'text-success'
  if (rate * 100 <= limits.yellow) return 'text-warning'
  return 'text-danger'
}

export function statusLabel(status) {
  return (
    {
      active: 'نشطة',
      redeemed: 'اتسلّمت',
      expired: 'منتهية',
      void: 'ملغية',
      unused: 'غير مستخدم',
      used: 'مستخدم',
      frozen: 'مجمّدة',
      pending: 'معلّقة',
      consumed: 'مستهلك',
      available: 'متاح',
      draft: 'مسودة',
      scheduled: 'مجدولة',
      completed: 'مكتملة',
      paused: 'متوقفة',
      stopped: 'متوقفة',
    }[status] || status
  )
}

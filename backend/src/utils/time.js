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
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')),
  }
}

export function dayKey(date = new Date()) {
  const { year, month, day } = cairoParts(date)
  // The loyalty day is the Cairo calendar day, so pending stamps roll over at midnight.
  const anchor = new Date(Date.UTC(year, month - 1, day))
  return anchor.toISOString().slice(0, 10)
}

export function cairoHour(date = new Date()) {
  return cairoParts(date).hour
}

export function cairoCalendarDayStartUtc(date = new Date()) {
  const { year, month, day } = cairoParts(date)
  for (const offsetHours of [2, 3]) {
    const ms = Date.UTC(year, month - 1, day, -offsetHours, 0, 0)
    const p = cairoParts(new Date(ms))
    if (p.year === year && p.month === month && p.day === day && p.hour === 0) return new Date(ms)
  }
  return new Date(Date.UTC(year, month - 1, day, -2, 0, 0))
}

export function pendingStampActivationFilter(date = new Date()) {
  // A stamp is eligible once the Cairo calendar day it belongs to has ended.
  // Using the stored `day` key (instead of scanAt) keeps the rule exact and
  // independent of DST / server timezone differences.
  return { status: 'pending', day: { $lt: dayKey(date) } }
}

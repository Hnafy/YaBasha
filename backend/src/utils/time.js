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
  const { year, month, day: rawDay, hour } = cairoParts(date)
  let day = rawDay
  if (hour < 5) day -= 1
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
  // Activate pending stamps after 12:00 AM Cairo (start of current Cairo calendar day).
  return { status: 'pending', scanAt: { $lt: cairoCalendarDayStartUtc(date) } }
}

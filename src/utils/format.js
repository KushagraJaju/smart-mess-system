// Small formatting helpers used across the app.

export function fmtClock(ms) {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function fmtClockSec(ms) {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

// 125 -> "02:05"
export function fmtDuration(totalSec) {
  const s = Math.max(0, Math.floor(totalSec))
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function minutesSince(ms, now) {
  return Math.max(0, Math.floor((now - ms) / 60000))
}

export function fmtWait(min) {
  if (!Number.isFinite(min)) return 'Counters closed'
  if (min <= 0) return 'No wait'
  if (min < 1) return '< 1 min'
  return `~${Math.round(min)} min`
}

export function average(list) {
  if (!list || list.length === 0) return 0
  return list.reduce((a, b) => a + b, 0) / list.length
}

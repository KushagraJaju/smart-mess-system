// ---------------------------------------------------------------
// Selectors: read-only helpers that DERIVE numbers from the state.
// Dashboards never store their own numbers; they call these, so
// every screen always shows the same, up-to-date values.
// ---------------------------------------------------------------
import { average } from '../utils/format.js'

export const ACTIVE_TICKET = ['registered', 'verified', 'serving']

// Crowd level from an occupancy percentage.
export function crowdLevel(pct) {
  if (pct < 40) return { key: 'low', label: 'Low' }
  if (pct < 70) return { key: 'moderate', label: 'Moderate' }
  if (pct < 90) return { key: 'high', label: 'High' }
  return { key: 'critical', label: 'Critical' }
}

export const pctOf = (count, capacity) => (capacity > 0 ? Math.round((count / capacity) * 100) : 0)

// ---------- Meal periods ----------
export const MEAL_PERIODS = [
  { id: 'breakfast', name: 'Breakfast', start: [7, 0], end: [10, 0] },
  { id: 'lunch', name: 'Lunch', start: [12, 0], end: [15, 0] },
  { id: 'snacks', name: 'Snacks', start: [16, 30], end: [18, 0] },
  { id: 'dinner', name: 'Dinner', start: [19, 30], end: [22, 30] },
]
const hm = ([h, m]) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
export const mealRange = (p) => `${hm(p.start)} – ${hm(p.end)}`

export function getMealPeriod(now, override = 'auto') {
  if (override && override !== 'auto') {
    const p = MEAL_PERIODS.find((x) => x.id === override)
    if (p) return { name: p.name, open: true, range: mealRange(p), overridden: true }
  }
  const d = new Date(now)
  const mins = d.getHours() * 60 + d.getMinutes()
  for (const p of MEAL_PERIODS) {
    const s = p.start[0] * 60 + p.start[1]
    const e = p.end[0] * 60 + p.end[1]
    if (mins >= s && mins < e) return { name: p.name, open: true, range: mealRange(p) }
  }
  const next = MEAL_PERIODS.find((p) => p.start[0] * 60 + p.start[1] > mins) || MEAL_PERIODS[0]
  return { name: 'Between meals', open: false, range: `Next: ${next.name} at ${hm(next.start)}` }
}

// ---------- Lookups ----------
export const studentById = (state, id) => state.students.find((s) => s.id === id)
export const activeTicketOf = (state, id) => state.tickets.find((t) => t.studentId === id && ACTIVE_TICKET.includes(t.status))
export const latestTicketOf = (state, id) => [...state.tickets].reverse().find((t) => t.studentId === id)
export const seatOf = (state, id) => state.seats.find((s) => s.studentId === id)
export const isInside = (state, id) => Boolean(state.inside[id])

// ---------- Seats ----------
export function seatStats(state) {
  const total = state.seats.length
  const occupied = state.seats.filter((s) => s.status === 'occupied').length
  const unavailable = state.seats.filter((s) => s.status === 'unavailable').length
  const guests = state.seats.filter((s) => s.status === 'occupied' && !s.studentId).length
  return { total, occupied, unavailable, available: total - occupied - unavailable, guests }
}

export function diningLimitMin(state, seat) {
  return state.config.diningLimitMin + (seat?.extraMin || 0)
}

export function overstayingSeats(state, now) {
  return state.seats.filter(
    (s) => s.status === 'occupied' && s.studentId && s.diningStart && (now - s.diningStart) / 60000 > diningLimitMin(state, s)
  )
}

// ---------- Queue ----------
export function openCounters(state) {
  return state.counters.filter((c) => c.status === 'open')
}

export function queueStats(state) {
  const active = state.tickets.filter((t) => ACTIVE_TICKET.includes(t.status))
  return {
    active: active.length,
    registered: active.filter((t) => t.status === 'registered').length,
    verified: active.filter((t) => t.status === 'verified').length,
    serving: active.filter((t) => t.status === 'serving').length,
    served: state.stats.served,
    cancelled: state.stats.cancelled,
    avgWait: average(state.stats.waitTimes),
    simulated: state.anon.queue,
  }
}

// Estimated wait (minutes) for someone joining the queue now, or for a given ticket.
export function queueWaitMin(state, ticket) {
  const open = openCounters(state).length
  if (open === 0) return Infinity
  const waiting = state.tickets.filter((t) => t.status === 'registered' || t.status === 'verified')
  let ahead = waiting.length
  if (ticket) {
    if (ticket.status === 'serving') return 0
    ahead = waiting.filter((t) => t.no < ticket.no).length
  }
  // Simulated (anonymous) people in the queue area also have to be served.
  return ((ahead + state.anon.queue) * state.config.serviceTimeMin) / open
}

export function queuePosition(state, ticket) {
  if (!ticket || ticket.status === 'serving') return 0
  return state.tickets.filter((t) => (t.status === 'registered' || t.status === 'verified') && t.no < ticket.no).length + 1
}

// ---------- Entrance ----------
export function entranceStats(state) {
  const { sensors, entrance, config } = state
  const camOffline = sensors.entranceCam === 'offline'
  const waiting = camOffline ? entrance.frozenWaiting : entrance.waiting
  const lanes = (sensors.qr === 'online' ? 1 : 0) + (sensors.rfid === 'online' ? 1 : 0)
  // With both readers down, staff verify manually (3x slower, one lane).
  const secPerPerson = lanes === 0 ? config.verifySec * 3 : config.verifySec / lanes
  const pct = pctOf(waiting, config.zoneCapacity.entrance)
  return {
    waiting,
    stale: camOffline,
    incoming: entrance.incoming,
    outgoing: entrance.outgoing,
    lanes,
    waitMin: (entrance.waiting * secPerPerson) / 60,
    pct,
    level: crowdLevel(pct),
  }
}

// ---------- Zones & overall occupancy ----------
// The four zones that together make up the whole mess floor plan.
export const ZONES = [
  { id: 'entrance', code: 'Z01', name: 'Entrance & Exit', purpose: 'Student access and verification', icon: '🚪' },
  { id: 'queue', code: 'Z02', name: 'Queue & Waiting', purpose: 'Queue registration and management', icon: '🧍' },
  { id: 'food', code: 'Z03', name: 'Food Distribution', purpose: 'Food collection and serving', icon: '🍛' },
  { id: 'dining', code: 'Z04', name: 'Dining & Seating', purpose: 'Seat allocation and dining', icon: '🪑' },
]
export const zoneById = (id) => ZONES.find((z) => z.id === id)

// Live occupancy of each zone. Every zone has its own configurable
// capacity (Admin -> Configuration). Z04's capacity is the seat count.
export function getZones(state) {
  const { anon } = state
  const inQueue = state.tickets.filter((t) => t.status === 'registered' || t.status === 'verified').length
  const atCounter = state.tickets.filter((t) => t.status === 'serving').length
  const seats = seatStats(state)
  const ent = entranceStats(state)
  const live = {
    entrance: { count: ent.waiting, capacity: zoneCapacity(state, 'entrance'), stale: ent.stale },
    queue: { count: inQueue + anon.queue, capacity: zoneCapacity(state, 'queue') },
    food: { count: atCounter + anon.food, capacity: zoneCapacity(state, 'food') },
    dining: { count: seats.occupied, capacity: zoneCapacity(state, 'dining') },
  }
  return ZONES.map((z) => {
    const { count, capacity, stale } = live[z.id]
    const pct = pctOf(count, capacity)
    return { ...z, count, capacity, stale: !!stale, pct, level: crowdLevel(pct) }
  })
}

export function zoneCapacity(state, id) {
  return id === 'dining' ? state.seats.length : state.config.zoneCapacity[id]
}

export function getOccupancy(state) {
  const named = Object.keys(state.inside).length
  const guests = seatStats(state).guests
  const count = named + state.anon.queue + state.anon.food + guests
  const pct = pctOf(count, state.config.messCapacity)
  return { count, named, simulated: count - named, capacity: state.config.messCapacity, pct, level: crowdLevel(pct) }
}

// ---------- Alerts (computed, never stored) ----------
export function getAlerts(state, now) {
  const alerts = []
  const add = (level, title, detail) => alerts.push({ id: `${level}-${title}`, level, title, detail })

  const occ = getOccupancy(state)
  if (occ.level.key === 'critical') add('danger', 'Mess at critical capacity', `${occ.count}/${occ.capacity} people inside (${occ.pct}%). Hold entries at the gate.`)
  else if (occ.level.key === 'high') add('warn', 'Mess occupancy high', `${occ.count}/${occ.capacity} inside (${occ.pct}%).`)

  getZones(state).forEach((z) => {
    if (z.level.key === 'critical') add('danger', `${z.code} ${z.name}: critical crowd`, `${z.count}/${z.capacity} (${z.pct}%).`)
    else if (z.level.key === 'high') add('warn', `${z.code} ${z.name}: high crowd`, `${z.count}/${z.capacity} (${z.pct}%).`)
  })

  const ent = entranceStats(state)
  if (ent.waiting >= 15) add('warn', 'Entrance congestion', `${ent.waiting} students waiting for verification, est. ${Math.ceil(ent.waitMin)} min.`)

  const sensorNames = { qr: 'QR scanner', rfid: 'RFID reader', entranceCam: 'Entrance people-counter camera', seatSensors: 'Seat occupancy sensors' }
  Object.entries(state.sensors).forEach(([k, v]) => {
    if (v === 'offline') add('danger', `${sensorNames[k]} offline`, 'Simulated hardware failure. Use manual controls until restored.')
  })

  const q = queueStats(state)
  if (openCounters(state).length === 0 && q.active + state.anon.queue > 0) add('danger', 'All food counters closed', `${q.active + state.anon.queue} people waiting in the queue.`)

  overstayingSeats(state, now).forEach((s) => {
    const st = studentById(state, s.studentId)
    add('warn', `Seat ${s.id} overstaying`, `${st?.name || 'Student'} has dined ${Math.floor((now - s.diningStart) / 60000)} min (limit ${diningLimitMin(state, s)} min).`)
  })

  const recentFails = state.scans.filter((x) => !x.ok && now - x.t < 5 * 60000).length
  if (recentFails >= 3) add('warn', 'Many failed scans', `${recentFails} failed verifications in the last 5 minutes.`)

  const lowNew = (state.feedback || []).filter((f) => f.status === 'new' && f.rating <= 2).length
  if (lowNew) add('warn', 'Low-rated feedback waiting', `${lowNew} new feedback with 1 or 2 stars. Check the Feedback page.`)

  return alerts.sort((a, b) => (a.level === b.level ? 0 : a.level === 'danger' ? -1 : 1))
}

// ---------- Feedback ----------
export const FEEDBACK_CATEGORIES = ['Food quality', 'Hygiene & cleanliness', 'Waiting time', 'Seating & crowding', 'Staff behaviour', 'Other']
export const FEEDBACK_STATUS = { new: 'New', acknowledged: 'Acknowledged', resolved: 'Resolved' }

export function feedbackStats(list) {
  const count = list.length
  const avg = count ? list.reduce((a, f) => a + f.rating, 0) / count : 0
  const distribution = [1, 2, 3, 4, 5].map((r) => list.filter((f) => f.rating === r).length)
  const byCategory = FEEDBACK_CATEGORIES.map((cat) => {
    const items = list.filter((f) => f.category === cat)
    return { cat, count: items.length, avg: items.length ? items.reduce((a, f) => a + f.rating, 0) / items.length : 0 }
  })
  const byZone = [{ id: 'general', code: '–', name: 'General' }, ...ZONES].map((z) => {
    const items = list.filter((f) => f.zone === z.id)
    return { ...z, count: items.length, avg: items.length ? items.reduce((a, f) => a + f.rating, 0) / items.length : 0 }
  })
  const newCount = list.filter((f) => f.status === 'new').length
  const resolved = list.filter((f) => f.status === 'resolved').length
  return { count, avg, distribution, byCategory, byZone, newCount, resolved, resolvedPct: pctOf(resolved, count) }
}

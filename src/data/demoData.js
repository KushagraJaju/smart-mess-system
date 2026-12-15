// ---------------------------------------------------------------
// Demo data: students, counters, default settings and the
// starting state of the mess. Everything here is made up.
// ---------------------------------------------------------------

export const STATE_VERSION = 4
export const SEATS_PER_TABLE = 4

export const DEFAULT_CONFIG = {
  seatCount: 48, // Z04 Dining & Seating capacity = number of seats
  messCapacity: 160, // max people inside the whole mess
  // Capacity of each zone: Z01 entrance, Z02 queue, Z03 food, Z04 dining (= seats)
  zoneCapacity: { entrance: 30, queue: 40, food: 20, dining: 48 },
  serviceTimeMin: 1.5, // avg minutes to serve one student at one counter
  verifySec: 12, // avg seconds to verify one student at one gate lane
  diningLimitMin: 25, // dining session length per student
  extensionMin: 5, // extra minutes per "request more time"
  maxExtensions: 2,
  mealOverride: 'auto', // 'auto' = follow the clock
}

const FIRST = [
  'Aarav', 'Diya', 'Rohan', 'Ananya', 'Kabir', 'Meera', 'Arjun', 'Isha', 'Vivaan', 'Saanvi',
  'Aditya', 'Kavya', 'Rahul', 'Priya', 'Karthik', 'Neha', 'Siddharth', 'Pooja', 'Yash', 'Riya',
  'Nikhil', 'Sneha', 'Varun', 'Aisha', 'Harsh', 'Tanvi', 'Manish', 'Divya', 'Ishaan', 'Nandini',
  'Akash', 'Shreya', 'Dev', 'Anjali', 'Pranav', 'Lakshmi', 'Om', 'Fatima', 'Rishi', 'Zoya',
]
const LAST = [
  'Sharma', 'Iyer', 'Gupta', 'Reddy', 'Singh', 'Nair', 'Patel', 'Menon', 'Rao', 'Das',
  'Kulkarni', 'Joshi', 'Verma', 'Pillai', 'Shetty', 'Mehta', 'Bose', 'Khan', 'Mishra', 'Kapoor',
]
const DEPTS = ['CSE', 'ECE', 'ME', 'CE', 'EEE', 'ISE']
const HOSTELS = ['Hostel A', 'Hostel B', 'Hostel C', 'Day Scholar']

// Two students have expired meal plans so a "failed verification" can be shown.
const EXPIRED = new Set([7, 23])

export function buildStudents() {
  return FIRST.map((first, i) => {
    const id = `S${1001 + i}`
    const dept = DEPTS[i % DEPTS.length]
    return {
      id,
      name: `${first} ${LAST[(i * 7) % LAST.length]}`,
      roll: `23${dept}${String(10 + i).padStart(3, '0')}`,
      dept,
      hostel: HOSTELS[i % HOSTELS.length],
      mealPlan: EXPIRED.has(i) ? 'Expired' : 'Active',
      rfid: `RF-${(0xa1f300 + i * 4111).toString(16).toUpperCase()}`,
      qr: `MESS-${id}-${(i * 37 + 11) % 97}`,
    }
  })
}

export function buildCounters() {
  return [
    { id: 1, name: 'Counter 1', menu: 'Veg Thali', status: 'open', ticketNo: null },
    { id: 2, name: 'Counter 2', menu: 'Non-Veg & Specials', status: 'open', ticketNo: null },
    { id: 3, name: 'Counter 3', menu: 'South Indian', status: 'open', ticketNo: null },
    { id: 4, name: 'Counter 4', menu: 'Beverages & Desserts', status: 'restocking', ticketNo: null },
  ]
}

export function emptySeat(id) {
  return {
    id,
    table: Math.ceil(id / SEATS_PER_TABLE),
    status: 'available', // available | occupied | unavailable
    studentId: null, // null + occupied = simulated guest
    since: null,
    diningStart: null,
    extraMin: 0,
    extensions: 0,
  }
}

export function buildSeats(count) {
  return Array.from({ length: count }, (_, i) => emptySeat(i + 1))
}

// Small seeded random generator so the sample data is the same every reset.
function seeded(seed) {
  let t = seed
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

// Entries per hour for a typical day (seeded demo history for the admin chart).
const TYPICAL_DAY = {
  7: 38, 8: 71, 9: 34, 10: 6, 11: 9, 12: 58, 13: 82, 14: 40,
  15: 7, 16: 21, 17: 30, 18: 8, 19: 44, 20: 76, 21: 39, 22: 10,
}

/**
 * Creates the full app state.
 * mode = 'sample' -> a busy mess with people already inside
 * mode = 'empty'  -> an empty mess at the start of a meal
 */
export function createInitialState({ mode = 'sample', now = Date.now(), config = DEFAULT_CONFIG, session } = {}) {
  const rand = seeded(42)
  const students = buildStudents()
  const MIN = 60 * 1000

  const state = {
    version: STATE_VERSION,
    seq: 0,
    logSeq: 0,
    config: structuredClone(config),
    session: session || { role: null, studentId: students[0].id },
    students,
    inside: {}, // studentId -> { since, method }
    tickets: [],
    nextTicket: 1,
    counters: buildCounters(),
    seats: buildSeats(config.seatCount),
    anon: { queue: 0, food: 0 }, // simulated (anonymous) people
    entrance: { waiting: 0, incoming: 0, outgoing: 0, frozenWaiting: 0 },
    sensors: { qr: 'online', rfid: 'online', entranceCam: 'online', seatSensors: 'online' },
    scans: [],
    log: [],
    stats: {
      failedScans: 0,
      served: 0,
      cancelled: 0,
      waitTimes: [],
      diningDurations: [],
      entriesByHour: { ...TYPICAL_DAY },
    },
    history: [],
    announcement: null,
    feedback: [], // student feedback, newest first
    nextFeedback: 1,
    notice: null,
  }

  const addLog = (t, kind, text) => {
    state.logSeq += 1
    state.log.unshift({ id: state.logSeq, t, kind, text })
  }

  if (mode === 'empty') {
    state.counters.forEach((c) => (c.status = 'open'))
    state.stats.entriesByHour = {}
    for (let i = 0; i < 20; i++) state.history.push({ t: now - (20 - i) * 15000, occupancy: 0, queue: 0, entrance: 0 })
    addLog(now, 'system', 'Demo started with an empty mess')
    return state
  }

  // ---- Sample "busy lunch" scenario ----
  // Student #0 (the default demo student) starts OUTSIDE so the walkthrough begins at the gate.
  const insideIdx = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15]
  insideIdx.forEach((idx, k) => {
    state.inside[students[idx].id] = { since: now - (30 - k * 2) * MIN, method: k % 2 ? 'RFID' : 'QR' }
  })

  // Queue tickets: two at counters, two verified, two just registered.
  state.nextTicket = 31
  const ticketPlan = [
    [1, 'serving', 1], [2, 'serving', 2], [3, 'verified'], [4, 'verified'], [5, 'registered'], [6, 'registered'],
  ]
  ticketPlan.forEach(([idx, status, counterId], k) => {
    const no = state.nextTicket++
    const createdAt = now - (12 - k * 2) * MIN
    state.tickets.push({
      no, studentId: students[idx].id, status, createdAt,
      verifiedAt: status !== 'registered' ? createdAt + MIN : null,
      calledAt: status === 'serving' ? now - (2 - k) * MIN : null,
      doneAt: null, counterId: counterId || null,
    })
    if (counterId) state.counters[counterId - 1].ticketNo = no
  })

  // Seated students (one is overstaying so the alert shows).
  const seatedPlan = [
    [8, 5, 14], [9, 6, 9], [10, 13, 31], [11, 18, 4], [12, 22, null], [13, 27, 20],
  ]
  seatedPlan.forEach(([idx, seatId, diningMinAgo]) => {
    const seat = state.seats[seatId - 1]
    if (!seat) return
    seat.status = 'occupied'
    seat.studentId = students[idx].id
    seat.since = now - ((diningMinAgo || 1) + 1) * MIN
    seat.diningStart = diningMinAgo ? now - diningMinAgo * MIN : null
  })

  // Simulated anonymous crowd.
  let guests = 0
  state.seats.forEach((seat) => {
    if (seat.status === 'available' && guests < 14 && rand() < 0.35) {
      seat.status = 'occupied'
      seat.since = now - Math.floor(rand() * 20) * MIN
      guests++
    }
  })
  state.seats[state.seats.length - 1].status = 'unavailable' // e.g. broken chair
  state.anon = { queue: 9, food: 4 }
  state.entrance = { waiting: 7, incoming: 14 + 9 + 4 + guests + 22, outgoing: 22, frozenWaiting: 7 }

  state.stats.failedScans = 2
  state.stats.served = 24
  state.stats.waitTimes = [4, 6, 3, 7, 5, 4, 8, 5, 6, 3]
  state.stats.diningDurations = [18, 22, 15, 24, 19, 21, 17, 26, 20, 16]

  state.scans = [
    { id: 2, t: now - 6 * MIN, studentId: students[7].id, dir: 'in', method: 'QR', ok: false, reason: 'Meal plan expired' },
    { id: 1, t: now - 9 * MIN, studentId: students[3].id, dir: 'in', method: 'RFID', ok: false, reason: 'Card not read clearly' },
  ]

  // Occupancy trend for the last ~5 minutes.
  for (let i = 0; i < 20; i++) {
    const actual = Object.keys(state.inside).length + state.anon.queue + state.anon.food + guests
    const occ = Math.max(0, actual - Math.round((19 - i) * 0.9) + Math.round(rand() * 4 - 2))
    state.history.push({ t: now - (20 - i) * 15000, occupancy: occ, queue: 10 + Math.round(rand() * 6), entrance: 4 + Math.round(rand() * 5) })
  }


  // Sample feedback from earlier meals, so the feedback dashboards are not empty.
  const HOUR = 60 * MIN
  const fbPlan = [
    [16, 5, 'Food quality', 'food', 'Paneer curry was really good today.', 'resolved', 'Thanks! We will tell the kitchen team.', 2, 'Lunch'],
    [17, 2, 'Waiting time', 'queue', 'Queue took almost 20 minutes, only 2 counters were open.', 'resolved', 'Counter 3 now opens at 12:15 on weekdays.', 26, 'Lunch'],
    [18, 4, 'Hygiene & cleanliness', 'dining', 'Tables were clean, but napkins ran out.', 'acknowledged', '', 21, 'Breakfast'],
    [19, 1, 'Seating & crowding', 'dining', 'Could not find a seat for 10 minutes during rush hour.', 'new', '', 1, 'Lunch'],
    [20, 3, 'Food quality', 'food', 'Rice was a bit cold.', 'acknowledged', '', 5, 'Lunch'],
    [21, 5, 'Staff behaviour', 'food', 'Counter staff were very polite.', 'resolved', 'Thank you for the kind words!', 30, 'Dinner'],
    [22, 2, 'Waiting time', 'entrance', 'The RFID reader at the gate was slow again.', 'new', '', 3, 'Lunch'],
    [24, 4, 'Other', 'general', 'Please add more fruit options at breakfast.', 'acknowledged', '', 22, 'Breakfast'],
    [25, 5, 'Seating & crowding', 'dining', 'Seat selection on the app saves so much time.', 'resolved', 'Glad it helps!', 28, 'Dinner'],
    [26, 3, 'Hygiene & cleanliness', 'food', 'Serving area floor was wet near counter 2.', 'resolved', 'Cleaning schedule updated.', 48, 'Lunch'],
    [27, 4, 'Food quality', 'food', 'Good dal, but less salt please.', 'new', '', 0.5, 'Lunch'],
  ]
  fbPlan.forEach(([idx, rating, category, zone, comment, status, reply, hoursAgo, meal], k) => {
    const t = now - hoursAgo * HOUR - Math.floor(rand() * 20) * MIN
    state.feedback.unshift({
      id: state.nextFeedback++,
      t,
      studentId: students[idx].id,
      anonymous: k % 4 === 3,
      rating,
      category,
      zone,
      meal,
      comment,
      status,
      reply,
      updatedAt: status === 'new' ? null : t + 40 * MIN,
    })
  })
  state.feedback.sort((a, b) => b.t - a.t)

  addLog(now - 30 * MIN, 'system', 'Lunch service started (sample data loaded)')
  addLog(now - 9 * MIN, 'warn', `Entry denied (RFID) – ${students[3].name}: Card not read clearly`)
  addLog(now - 6 * MIN, 'warn', `Entry denied (QR) – ${students[7].name}: Meal plan expired`)
  addLog(now - 2 * MIN, 'info', 'Counter 4 set to restocking')
  return state
}

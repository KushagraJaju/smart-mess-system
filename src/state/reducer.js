// ---------------------------------------------------------------
// The reducer: the ONLY place where the mess state changes.
//
// Every button in the app calls act('ACTION_NAME', {...}). The
// store adds `now` (timestamp) and `rnd` (random numbers) to the
// action, so this file stays predictable and easy to test.
//
// Each handler receives a COPY of the state (draft) and edits it.
// All the business rules live here, e.g.
//   - no duplicate entry for a student already inside
//   - no two students on the same seat
//   - queue numbers always increase
// ---------------------------------------------------------------
import { createInitialState, emptySeat, SEATS_PER_TABLE } from '../data/demoData.js'
import { ACTIVE_TICKET, FEEDBACK_CATEGORIES, FEEDBACK_STATUS, ZONES, getMealPeriod, studentById } from './selectors.js'
import { fmtClock } from '../utils/format.js'

const MAX_LOG = 200
const MAX_SCANS = 60

// ---------- helpers ----------
function notify(d, type, text) {
  d.notice = { id: d.seq, type, text }
}

function log(d, a, kind, text) {
  d.logSeq += 1
  d.log.unshift({ id: d.logSeq, t: a.now, kind, text })
  if (d.log.length > MAX_LOG) d.log.length = MAX_LOG
}

function pushScan(d, a, scan) {
  d.logSeq += 1
  d.scans.unshift({ id: d.logSeq, t: a.now, ...scan })
  if (d.scans.length > MAX_SCANS) d.scans.length = MAX_SCANS
}

function nameOf(d, id) {
  return studentById(d, id)?.name || id || 'Unknown'
}

function countEntries(d, a, n) {
  const hour = new Date(a.now).getHours()
  d.stats.entriesByHour[hour] = (d.stats.entriesByHour[hour] || 0) + n
}

// Turns the action's random numbers into a simple random() function.
function randomFrom(a) {
  let i = 0
  return () => a.rnd[i++ % a.rnd.length]
}

const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

function releaseSeat(d, a, seat) {
  if (seat.studentId && seat.diningStart) {
    d.stats.diningDurations.push(Math.round((a.now - seat.diningStart) / 60000))
    if (d.stats.diningDurations.length > 50) d.stats.diningDurations.shift()
  }
  Object.assign(seat, emptySeat(seat.id))
}

function freeCounterOf(d, ticket) {
  const c = d.counters.find((x) => x.ticketNo === ticket.no)
  if (c) c.ticketNo = null
}

// When a student leaves: close their ticket and free their seat.
function exitStudent(d, a, studentId) {
  delete d.inside[studentId]
  const t = d.tickets.find((x) => x.studentId === studentId && ACTIVE_TICKET.includes(x.status))
  if (t) {
    freeCounterOf(d, t)
    t.status = 'cancelled'
    t.doneAt = a.now
    d.stats.cancelled++
  }
  const seat = d.seats.find((s) => s.studentId === studentId)
  if (seat) releaseSeat(d, a, seat)
}

// Simulated guests take random free seats. Returns how many were seated.
function occupyGuestSeats(d, a, n) {
  const random = randomFrom(a)
  const free = d.seats.filter((s) => s.status === 'available')
  let placed = 0
  while (placed < n && free.length) {
    const seat = free.splice(Math.floor(random() * free.length), 1)[0]
    seat.status = 'occupied'
    seat.since = a.now
    placed++
  }
  return placed
}

// Oldest simulated guests leave first. Returns how many left.
function releaseGuestSeats(d, a, n) {
  const guests = d.seats.filter((s) => s.status === 'occupied' && !s.studentId).sort((x, y) => x.since - y.since)
  const leaving = guests.slice(0, n)
  leaving.forEach((s) => releaseSeat(d, a, s))
  return leaving.length
}

// ---------- simulated crowd flow: gate -> queue -> counters -> seats -> exit ----------
function simArrive(d, n) {
  d.entrance.waiting = clamp(d.entrance.waiting + n, 0, 500)
}
function simAdmit(d, a, n) {
  const m = Math.min(n, d.entrance.waiting)
  d.entrance.waiting -= m
  d.anon.queue += m
  d.entrance.incoming += m
  countEntries(d, a, m)
  return m
}
function simServe(d, n) {
  if (!d.counters.some((c) => c.status === 'open')) return 0
  const m = Math.min(n, d.anon.queue)
  d.anon.queue -= m
  d.anon.food += m
  return m
}
function simSeat(d, a, n) {
  const placed = occupyGuestSeats(d, a, Math.min(n, d.anon.food))
  d.anon.food -= placed
  return placed
}
function simLeave(d, a, n) {
  const left = releaseGuestSeats(d, a, n)
  d.entrance.outgoing += left
  return left
}

// ---------- action handlers ----------
const handlers = {
  // ----- demo login -----
  LOGIN(d, a) {
    d.session.role = a.role
    if (a.studentId) d.session.studentId = a.studentId
    const who = a.role === 'student' ? nameOf(d, d.session.studentId) : a.role
    log(d, a, 'system', `Demo login: ${who} (${a.role})`)
  },
  LOGOUT(d) {
    d.session.role = null
  },
  SWITCH_STUDENT(d, a) {
    d.session.studentId = a.studentId
    notify(d, 'info', `Now viewing as ${nameOf(d, a.studentId)}`)
  },

  // ----- entry & exit (QR / RFID / manual) -----
  SCAN_ENTRY(d, a) {
    const s = studentById(d, a.studentId)
    const method = a.method || 'QR'
    const fail = (reason) => {
      d.stats.failedScans++
      pushScan(d, a, { studentId: a.studentId, dir: 'in', method, ok: false, reason })
      log(d, a, 'warn', `Entry denied (${method}) – ${nameOf(d, a.studentId)}: ${reason}`)
      notify(d, 'error', `Entry denied: ${reason}`)
    }
    if (!s) return fail('Card / QR not recognised')
    if (a.failReason) return fail(a.failReason)
    if (method === 'QR' && d.sensors.qr === 'offline') return fail('QR scanner offline – use RFID or manual verification')
    if (method === 'RFID' && d.sensors.rfid === 'offline') return fail('RFID reader offline – use QR or manual verification')
    if (s.mealPlan !== 'Active') return fail('Meal plan expired')
    if (d.inside[s.id]) return fail(`Duplicate entry blocked – already inside since ${fmtClock(d.inside[s.id].since)}`)

    d.inside[s.id] = { since: a.now, method }
    d.entrance.incoming++
    if (d.entrance.waiting > 0) d.entrance.waiting--
    countEntries(d, a, 1)
    pushScan(d, a, { studentId: s.id, dir: 'in', method, ok: true })
    log(d, a, 'ok', `Entry verified (${method}) – ${s.name}`)
    notify(d, 'success', `Entry verified via ${method}: welcome, ${s.name.split(' ')[0]}!`)
  },

  SCAN_EXIT(d, a) {
    const s = studentById(d, a.studentId)
    const method = a.method || 'QR'
    const fail = (reason) => {
      pushScan(d, a, { studentId: a.studentId, dir: 'out', method, ok: false, reason })
      log(d, a, 'warn', `Exit scan rejected (${method}) – ${nameOf(d, a.studentId)}: ${reason}`)
      notify(d, 'error', `Exit rejected: ${reason}`)
    }
    if (!s) return fail('Card / QR not recognised')
    if (!d.inside[s.id]) return fail('No active entry – student is not inside')
    if (method === 'QR' && d.sensors.qr === 'offline') return fail('QR scanner offline')
    if (method === 'RFID' && d.sensors.rfid === 'offline') return fail('RFID reader offline')

    exitStudent(d, a, s.id)
    d.entrance.outgoing++
    pushScan(d, a, { studentId: s.id, dir: 'out', method, ok: true })
    log(d, a, 'info', `Exit recorded (${method}) – ${s.name}`)
    notify(d, 'success', `Exit recorded for ${s.name}. Seat and queue entry released.`)
  },

  // ----- queue -----
  QUEUE_REGISTER(d, a) {
    const s = studentById(d, a.studentId)
    if (!s) return
    if (!d.inside[s.id]) return notify(d, 'error', 'Scan in at the entrance before joining the queue.')
    const existing = d.tickets.find((t) => t.studentId === s.id && ACTIVE_TICKET.includes(t.status))
    if (existing) return notify(d, 'error', `You already hold queue number #${existing.no}.`)
    const no = d.nextTicket++
    d.tickets.push({ no, studentId: s.id, status: 'registered', createdAt: a.now, verifiedAt: null, calledAt: null, doneAt: null, counterId: null })
    log(d, a, 'info', `Queue #${no} registered – ${s.name}`)
    notify(d, 'success', `Queue number #${no} generated. Wait for staff verification.`)
  },

  QUEUE_VERIFY(d, a) {
    const t = d.tickets.find((x) => x.no === a.no)
    if (!t || t.status !== 'registered') return
    t.status = 'verified'
    t.verifiedAt = a.now
    log(d, a, 'info', `Queue #${t.no} verified by staff – ${nameOf(d, t.studentId)}`)
    notify(d, 'success', `Queue #${t.no} verified`)
  },

  QUEUE_VERIFY_ALL(d, a) {
    const list = d.tickets.filter((t) => t.status === 'registered')
    list.forEach((t) => {
      t.status = 'verified'
      t.verifiedAt = a.now
    })
    log(d, a, 'info', `Staff verified ${list.length} queue registrations`)
    notify(d, list.length ? 'success' : 'info', list.length ? `${list.length} registrations verified` : 'Nothing to verify')
  },

  // Send a ticket to a counter (a.no given) or the next verified ticket (a.no missing).
  QUEUE_SERVE(d, a) {
    const t = a.no ? d.tickets.find((x) => x.no === a.no) : d.tickets.filter((x) => x.status === 'verified').sort((x, y) => x.no - y.no)[0]
    if (!t) {
      const pending = d.tickets.some((x) => x.status === 'registered')
      return notify(d, 'info', pending ? 'Verify registrations first, then serve.' : 'No verified students waiting.')
    }
    if (t.status !== 'verified') return notify(d, 'error', `Queue #${t.no} must be verified before serving.`)
    const counter = d.counters.find((c) => c.status === 'open' && !c.ticketNo)
    if (!counter) return notify(d, 'error', 'No free open counter. Complete an order or open a counter.')
    t.status = 'serving'
    t.calledAt = a.now
    t.counterId = counter.id
    counter.ticketNo = t.no
    log(d, a, 'info', `Queue #${t.no} called to ${counter.name} – ${nameOf(d, t.studentId)}`)
    notify(d, 'success', `#${t.no} → ${counter.name}`)
  },

  QUEUE_COMPLETE(d, a) {
    const t = d.tickets.find((x) => x.no === a.no)
    if (!t || t.status !== 'serving') return
    freeCounterOf(d, t)
    t.status = 'served'
    t.doneAt = a.now
    d.stats.served++
    d.stats.waitTimes.push(Math.max(1, Math.round((t.calledAt - t.createdAt) / 60000)))
    if (d.stats.waitTimes.length > 50) d.stats.waitTimes.shift()
    log(d, a, 'ok', `Food collected – queue #${t.no} (${nameOf(d, t.studentId)})`)
    notify(d, 'success', `Queue #${t.no} completed: food collected`)
  },

  QUEUE_CANCEL(d, a) {
    const t = d.tickets.find((x) => x.no === a.no)
    if (!t || !ACTIVE_TICKET.includes(t.status)) return
    freeCounterOf(d, t)
    t.status = 'cancelled'
    t.doneAt = a.now
    d.stats.cancelled++
    log(d, a, 'info', `Queue #${t.no} cancelled – ${nameOf(d, t.studentId)}`)
    notify(d, 'info', `Queue #${t.no} cancelled`)
  },

  COUNTER_SET(d, a) {
    const c = d.counters.find((x) => x.id === a.id)
    if (!c) return
    c.status = a.status
    if (a.status !== 'open' && c.ticketNo) {
      // send the student back to the waiting list
      const t = d.tickets.find((x) => x.no === c.ticketNo)
      if (t) {
        t.status = 'verified'
        t.counterId = null
      }
      c.ticketNo = null
    }
    log(d, a, 'info', `${c.name} set to ${a.status}`)
    notify(d, 'info', `${c.name} is now ${a.status}`)
  },

  // ----- seating -----
  SEAT_SELECT(d, a) {
    const s = studentById(d, a.studentId)
    const seat = d.seats.find((x) => x.id === a.seatId)
    if (!s || !seat) return
    if (!d.inside[s.id]) return notify(d, 'error', 'Scan in at the entrance before choosing a seat.')
    if (seat.studentId === s.id) return notify(d, 'info', `Seat ${seat.id} is already yours.`)
    // Duplicate-allocation check: the seat must still be free at the moment of booking.
    if (seat.status === 'occupied') return notify(d, 'error', `Seat ${seat.id} is already taken. Please pick a green seat.`)
    if (seat.status === 'unavailable') return notify(d, 'error', `Seat ${seat.id} is unavailable (maintenance).`)
    const current = d.seats.find((x) => x.studentId === s.id)
    if (current && current.diningStart) return notify(d, 'error', `Finish your dining session at seat ${current.id} before moving.`)
    if (current) releaseSeat(d, a, current)
    Object.assign(seat, { status: 'occupied', studentId: s.id, since: a.now })
    log(d, a, 'info', `Seat ${seat.id} (table ${seat.table}) selected – ${s.name}`)
    notify(d, 'success', current ? `Moved from seat ${current.id} to seat ${seat.id}` : `Seat ${seat.id} is yours. Start your dining timer when you sit.`)
  },

  SEAT_LEAVE(d, a) {
    const seat = d.seats.find((x) => x.studentId === a.studentId)
    if (!seat) return
    releaseSeat(d, a, seat)
    log(d, a, 'info', `Seat ${seat.id} released – ${nameOf(d, a.studentId)}`)
    notify(d, 'info', `Seat ${seat.id} released`)
  },

  // Staff manual seat update: available | occupied (guest) | unavailable
  SEAT_SET(d, a) {
    const seat = d.seats.find((x) => x.id === a.seatId)
    if (!seat) return
    const who = seat.studentId ? nameOf(d, seat.studentId) : null
    if (a.status === 'available') {
      releaseSeat(d, a, seat)
      log(d, a, 'info', `Staff released seat ${seat.id}${who ? ` (was ${who})` : ''}`)
      return notify(d, 'success', `Seat ${seat.id} is now available`)
    }
    if (seat.studentId) return notify(d, 'error', `Seat ${seat.id} is held by ${who}. Release it first.`)
    if (a.status === 'occupied') {
      Object.assign(seat, { status: 'occupied', since: a.now })
      log(d, a, 'info', `Staff marked seat ${seat.id} occupied (walk-in guest)`)
      return notify(d, 'success', `Seat ${seat.id} marked occupied`)
    }
    if (a.status === 'unavailable') {
      Object.assign(seat, { ...emptySeat(seat.id), status: 'unavailable' })
      log(d, a, 'info', `Staff marked seat ${seat.id} unavailable`)
      return notify(d, 'info', `Seat ${seat.id} marked unavailable`)
    }
  },

  // ----- dining session -----
  DINING_START(d, a) {
    const seat = d.seats.find((x) => x.studentId === a.studentId)
    if (!seat) return notify(d, 'error', 'Select a seat before starting the dining timer.')
    if (seat.diningStart) return
    seat.diningStart = a.now
    log(d, a, 'info', `Dining started at seat ${seat.id} – ${nameOf(d, a.studentId)}`)
    notify(d, 'success', `Dining timer started (${d.config.diningLimitMin} min)`)
  },

  DINING_EXTEND(d, a) {
    const seat = d.seats.find((x) => x.studentId === a.studentId)
    if (!seat || !seat.diningStart) return
    if (seat.extensions >= d.config.maxExtensions) return notify(d, 'error', 'Maximum extra time already used.')
    seat.extensions++
    seat.extraMin += d.config.extensionMin
    log(d, a, 'info', `+${d.config.extensionMin} min requested at seat ${seat.id} – ${nameOf(d, a.studentId)}`)
    notify(d, 'success', `Extra ${d.config.extensionMin} minutes added`)
  },

  DINING_FINISH(d, a) {
    const seat = d.seats.find((x) => x.studentId === a.studentId)
    if (!seat || !seat.diningStart) return
    const mins = Math.max(0, Math.round((a.now - seat.diningStart) / 60000))
    const id = seat.id
    releaseSeat(d, a, seat)
    log(d, a, 'ok', `Dining finished at seat ${id} after ${mins} min – ${nameOf(d, a.studentId)}`)
    notify(d, 'success', `Thanks! Seat ${id} released for the next student.`)
  },

  // ----- crowd simulation -----
  ZONE_ADJUST(d, a) {
    const { zone, delta } = a
    if (zone === 'entrance') simArrive(d, delta)
    else if (zone === 'queue' || zone === 'food') {
      const before = d.anon[zone]
      d.anon[zone] = clamp(before + delta, 0, 500)
      const change = d.anon[zone] - before
      if (change > 0) {
        d.entrance.incoming += change
        countEntries(d, a, change)
      } else d.entrance.outgoing += -change
    } else if (zone === 'dining') {
      if (delta > 0) {
        const placed = occupyGuestSeats(d, a, delta)
        d.entrance.incoming += placed
        countEntries(d, a, placed)
        if (placed < delta) notify(d, 'info', 'Dining area full – no more free seats')
      } else simLeave(d, a, -delta)
    }
    log(d, a, 'sim', `Simulated ${delta > 0 ? '+' : ''}${delta} people in ${zone} zone`)
  },

  SIM_FLOW(d, a) {
    const n = a.n || 5
    let moved = 0
    if (a.step === 'arrive') simArrive(d, (moved = n))
    if (a.step === 'admit') moved = simAdmit(d, a, n)
    if (a.step === 'serve') {
      moved = simServe(d, n)
      if (!d.counters.some((c) => c.status === 'open')) notify(d, 'error', 'All counters closed – nobody can be served')
    }
    if (a.step === 'seat') moved = simSeat(d, a, n)
    if (a.step === 'leave') moved = simLeave(d, a, n)
    log(d, a, 'sim', `Simulated flow "${a.step}": ${moved} people moved`)
  },

  // One random step of the whole flow (used by Auto-simulate).
  SIM_TICK(d, a) {
    const r = randomFrom(a)
    const rush = r() < 0.5
    simArrive(d, Math.floor(r() * (rush ? 5 : 3)))
    simAdmit(d, a, 1 + Math.floor(r() * 3))
    simServe(d, Math.floor(r() * 3))
    simSeat(d, a, Math.floor(r() * 3))
    simLeave(d, a, Math.floor(r() * 3))
  },

  CROWD_PRESET(d, a) {
    if (a.preset === 'rush') {
      simArrive(d, 22)
      d.anon.queue += 18
      d.anon.food += 8
      const free = d.seats.filter((s) => s.status === 'available').length
      const placed = occupyGuestSeats(d, a, Math.ceil(free * 0.7))
      d.entrance.incoming += 26 + placed
      countEntries(d, a, 26 + placed)
      log(d, a, 'sim', 'Simulated RUSH HOUR')
      notify(d, 'info', 'Rush hour simulated: crowd added to every zone')
    } else {
      const keep = a.preset === 'calm'
      const removed = d.anon.queue - (keep ? Math.min(d.anon.queue, 3) : 0) + d.anon.food - (keep ? Math.min(d.anon.food, 2) : 0)
      d.anon.queue = keep ? Math.min(d.anon.queue, 3) : 0
      d.anon.food = keep ? Math.min(d.anon.food, 2) : 0
      d.entrance.waiting = keep ? Math.min(d.entrance.waiting, 2) : 0
      const guests = d.seats.filter((s) => s.status === 'occupied' && !s.studentId).length
      const left = releaseGuestSeats(d, a, keep ? Math.max(0, guests - 4) : guests)
      d.entrance.outgoing += removed + left
      log(d, a, 'sim', keep ? 'Simulated CALM period' : 'Cleared all simulated crowd')
      notify(d, 'info', keep ? 'Crowd reduced to a calm level' : 'All simulated crowd cleared')
    }
  },

  // ----- sensors & corrections -----
  SENSOR_SET(d, a) {
    if (a.sensor === 'entranceCam' && a.status === 'offline') d.entrance.frozenWaiting = d.entrance.waiting
    d.sensors[a.sensor] = a.status
    const label = { qr: 'QR scanner', rfid: 'RFID reader', entranceCam: 'Entrance camera', seatSensors: 'Seat sensors' }[a.sensor]
    log(d, a, a.status === 'offline' ? 'warn' : 'ok', `${label} ${a.status === 'offline' ? 'FAILED (simulated)' : 'restored'}`)
    notify(d, a.status === 'offline' ? 'error' : 'success', `${label} ${a.status === 'offline' ? 'is offline' : 'is back online'}`)
  },

  CORRECT_COUNTS(d, a) {
    const v = a.values
    const num = (x) => (Number.isFinite(Number(x)) && x !== '' ? Math.max(0, Math.round(Number(x))) : null)
    if (num(v.waiting) !== null) d.entrance.waiting = num(v.waiting)
    if (num(v.queue) !== null) d.anon.queue = num(v.queue)
    if (num(v.food) !== null) d.anon.food = num(v.food)
    if (num(v.incoming) !== null) d.entrance.incoming = num(v.incoming)
    if (num(v.outgoing) !== null) d.entrance.outgoing = num(v.outgoing)
    log(d, a, 'info', 'Staff applied manual count corrections')
    notify(d, 'success', 'Manual corrections applied')
  },

  FORCE_EXIT(d, a) {
    if (!d.inside[a.studentId]) return
    exitStudent(d, a, a.studentId)
    d.entrance.outgoing++
    pushScan(d, a, { studentId: a.studentId, dir: 'out', method: 'Manual', ok: true })
    log(d, a, 'info', `Staff checked out ${nameOf(d, a.studentId)} manually`)
    notify(d, 'success', `${nameOf(d, a.studentId)} checked out`)
  },

  ANNOUNCE(d, a) {
    const text = (a.text || '').trim()
    d.announcement = text ? { text, t: a.now } : null
    log(d, a, 'info', text ? `Announcement posted: "${text}"` : 'Announcement cleared')
    notify(d, 'success', text ? 'Announcement shown to students' : 'Announcement cleared')
  },


  // ----- feedback -----
  FEEDBACK_SUBMIT(d, a) {
    const st = studentById(d, a.studentId)
    if (!st) return notify(d, 'error', 'Unknown student')
    const rating = Math.round(Number(a.rating))
    if (!(rating >= 1 && rating <= 5)) return notify(d, 'error', 'Please choose a rating from 1 to 5 stars')
    if (!FEEDBACK_CATEGORIES.includes(a.category)) return notify(d, 'error', 'Please choose what your feedback is about')
    const zone = a.zone === 'general' || ZONES.some((z) => z.id === a.zone) ? a.zone : 'general'
    const comment = String(a.comment || '').trim().slice(0, 300)
    if (rating <= 2 && comment.length < 5) return notify(d, 'warn', 'For 1 or 2 stars, please write a few words about what went wrong')
    const last = d.feedback.find((f) => f.studentId === st.id)
    if (last && a.now - last.t < 60 * 1000) return notify(d, 'warn', 'You just sent feedback. Please wait a minute before sending more.')
    d.feedback.unshift({
      id: d.nextFeedback++,
      t: a.now,
      studentId: st.id,
      anonymous: !!a.anonymous,
      rating,
      category: a.category,
      zone,
      meal: getMealPeriod(a.now, d.config.mealOverride).name,
      comment,
      status: 'new',
      reply: '',
      updatedAt: null,
    })
    if (d.feedback.length > 150) d.feedback.length = 150
    log(d, a, rating <= 2 ? 'warn' : 'info', `Feedback ${'★'.repeat(rating)} (${a.category}) from ${a.anonymous ? 'an anonymous student' : st.name}`)
    notify(d, 'success', 'Thank you! Your feedback was sent to the mess team.')
  },

  FEEDBACK_UPDATE(d, a) {
    const f = d.feedback.find((x) => x.id === a.id)
    if (!f) return notify(d, 'error', 'Feedback not found')
    if (a.status && !FEEDBACK_STATUS[a.status]) return notify(d, 'error', 'Unknown status')
    const reply = a.reply != null ? String(a.reply).trim().slice(0, 300) : f.reply
    if (a.status === f.status && reply === f.reply) return notify(d, 'info', 'Nothing to update')
    if (a.status) f.status = a.status
    f.reply = reply
    f.updatedAt = a.now
    log(d, a, 'info', `Feedback #${f.id} marked ${FEEDBACK_STATUS[f.status].toLowerCase()}${reply && a.reply != null ? ' with a reply' : ''}`)
    notify(d, 'success', `Feedback #${f.id}: ${FEEDBACK_STATUS[f.status]}`)
  },

  // ----- admin -----
  CONFIG_UPDATE(d, a) {
    const next = { ...d.config, ...a.config, zoneCapacity: { ...d.config.zoneCapacity, ...(a.config.zoneCapacity || {}) } }
    // Z04 capacity and the number of seats are the same number.
    if (a.config.zoneCapacity && a.config.zoneCapacity.dining != null) next.seatCount = a.config.zoneCapacity.dining
    const newCount = clamp(Math.round(next.seatCount), SEATS_PER_TABLE, 120)
    next.seatCount = newCount
    next.zoneCapacity.dining = newCount
    ;['entrance', 'queue', 'food'].forEach((z) => (next.zoneCapacity[z] = clamp(Math.round(next.zoneCapacity[z]) || 1, 1, 500)))
    if (newCount !== d.seats.length) {
      if (newCount < d.seats.length) {
        d.seats.slice(newCount).forEach((s) => releaseSeat(d, a, s))
        d.seats = d.seats.slice(0, newCount)
      } else {
        for (let id = d.seats.length + 1; id <= newCount; id++) d.seats.push(emptySeat(id))
      }
    }
    d.config = next
    log(d, a, 'system', 'Admin updated configuration')
    notify(d, 'success', 'Configuration saved')
  },

  SNAPSHOT(d, a) {
    // occupancy is recomputed here to keep history in the state
    const guests = d.seats.filter((s) => s.status === 'occupied' && !s.studentId).length
    const occupancy = Object.keys(d.inside).length + d.anon.queue + d.anon.food + guests
    const queue = d.tickets.filter((t) => t.status === 'registered' || t.status === 'verified').length + d.anon.queue
    d.history.push({ t: a.now, occupancy, queue, entrance: d.entrance.waiting })
    if (d.history.length > 40) d.history.shift()
  },
}

export function reducer(state, action) {
  if (action.type === 'RESET') {
    const fresh = createInitialState({ mode: action.mode, now: action.now, session: state.session })
    fresh.seq = state.seq + 1
    fresh.notice = { id: fresh.seq, type: 'success', text: action.mode === 'empty' ? 'Demo reset: empty mess' : 'Demo reset: sample lunch crowd loaded' }
    return fresh
  }
  const handler = handlers[action.type]
  if (!handler) return state
  const draft = structuredClone(state)
  draft.seq += 1
  draft.notice = action.type === 'SNAPSHOT' || action.type === 'SIM_TICK' ? state.notice : null
  handler(draft, action)
  return draft
}

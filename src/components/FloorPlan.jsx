// ---------------------------------------------------------------
// Top-down 2D floor plan of the mess.
// mode: 'view' (read only) | 'student' (pick a seat) | 'staff' (manage seats)
// ---------------------------------------------------------------
import { useStore, useNow } from '../state/store.jsx'
import { diningLimitMin, entranceStats, getZones } from '../state/selectors.js'
import { SEATS_PER_TABLE } from '../data/demoData.js'

function People({ count, max = 24 }) {
  const shown = Math.min(count, max)
  return (
    <div className="people">
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} className="person" />
      ))}
      {count > max && <span className="people-more">+{count - max}</span>}
      {count === 0 && <span className="muted small">empty</span>}
    </div>
  )
}

export function SeatLegend() {
  return (
    <div className="legend seat-legend">
      <span><i className="seat-dot available" /> Available</span>
      <span><i className="seat-dot occupied" /> Occupied</span>
      <span><i className="seat-dot unavailable" /> Unavailable</span>
      <span><i className="seat-dot mine" /> Your seat</span>
      <span><i className="seat-dot overdue" /> Over time</span>
      <span><i className="seat-dot guest" /> Simulated guest</span>
    </div>
  )
}

export default function FloorPlan({ mode = 'view', onSeatClick, selectedSeatId, myStudentId }) {
  const { state } = useStore()
  const now = useNow(5000)
  const zones = getZones(state)
  const zone = (id) => zones.find((z) => z.id === id)
  const ent = entranceStats(state)

  // group seats into tables of 4
  const tables = []
  state.seats.forEach((s) => {
    const idx = Math.ceil(s.id / SEATS_PER_TABLE) - 1
    if (!tables[idx]) tables[idx] = []
    tables[idx].push(s)
  })

  const seatClass = (s) => {
    const cls = ['seat', s.status]
    if (s.status === 'occupied' && !s.studentId) cls.push('guest')
    if (myStudentId && s.studentId === myStudentId) cls.push('mine')
    if (s.diningStart && (now - s.diningStart) / 60000 > diningLimitMin(state, s)) cls.push('overdue')
    if (selectedSeatId === s.id) cls.push('selected')
    return cls.join(' ')
  }
  const seatTitle = (s) => {
    if (s.status === 'unavailable') return `Seat ${s.id}: unavailable`
    if (s.status === 'available') return `Seat ${s.id}: available`
    const who = s.studentId ? state.students.find((x) => x.id === s.studentId)?.name : 'Simulated guest'
    return `Seat ${s.id}: occupied by ${mode === 'student' && s.studentId !== myStudentId ? 'another student' : who}`
  }

  const renderSeat = (s) =>
    s ? (
      <button
        key={s.id}
        type="button"
        className={seatClass(s)}
        title={seatTitle(s)}
        disabled={mode === 'view'}
        onClick={() => onSeatClick && onSeatClick(s)}
      >
        {s.id}
      </button>
    ) : (
      <span className="seat seat-none" />
    )

  const head = (id) => {
    const z = zone(id)
    return (
      <div className="fp-head">
        <span className="fp-code">{z.code}</span>
        <span className="fp-name">{z.icon} {z.name}</span>
        <span className={`fp-level level-${z.level.key}`} title={`${z.count} of ${z.capacity} (${z.pct}%)`}>
          {z.count}/{z.capacity} · {z.pct}% · {z.level.label}
        </span>
      </div>
    )
  }

  return (
    <div className="floor">
      <div className={`fp-area fp-z01 edge-${zone('entrance').level.key}`}>
        {head('entrance')}
        <div className="fp-split">
          <div className="fp-sub">
            <div className="fp-subtitle">Gate · waiting</div>
            <People count={ent.waiting} max={18} />
            <div className="fp-meta">
              <span>⬇ In {ent.incoming}</span>
              <span>⬆ Out {ent.outgoing}</span>
            </div>
            {ent.stale && <div className="stale-note">Camera offline</div>}
          </div>
          <div className="fp-sub">
            <div className="fp-subtitle">🛂 Verification</div>
            <div className="fp-meta col">
              <span className={`chip ${state.sensors.qr}`}>QR {state.sensors.qr}</span>
              <span className={`chip ${state.sensors.rfid}`}>RFID {state.sensors.rfid}</span>
            </div>
          </div>
        </div>
      </div>

      <div className={`fp-area fp-z02 edge-${zone('queue').level.key}`}>
        {head('queue')}
        <People count={zone('queue').count} max={30} />
      </div>

      <div className={`fp-area fp-z03 edge-${zone('food').level.key}`}>
        {head('food')}
        <div className="fp-counters">
          {state.counters.map((c) => (
            <div key={c.id} className={`fp-counter ${c.status}`} title={`${c.name} – ${c.menu} (${c.status})`}>
              <strong>{c.id}</strong>
              <span>{c.ticketNo ? `#${c.ticketNo}` : c.status === 'open' ? 'free' : c.status}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={`fp-area fp-z04 edge-${zone('dining').level.key}`}>
        {head('dining')}
        {state.sensors.seatSensors === 'offline' && (
          <div className="stale-note">⚠ Seat sensors offline – availability updated manually by staff</div>
        )}
        <div className="tables">
          {tables.map((seats, i) => (
            <div className="table-unit" key={i}>
              <div className="seat-row">
                {renderSeat(seats[0])}
                {renderSeat(seats[1])}
              </div>
              <div className="table-top">T{i + 1}</div>
              <div className="seat-row">
                {renderSeat(seats[2])}
                {renderSeat(seats[3])}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

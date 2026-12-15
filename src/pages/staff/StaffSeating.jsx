import { useState } from 'react'
import { useStore, useNow } from '../../state/store.jsx'
import { diningLimitMin, overstayingSeats, seatStats, studentById } from '../../state/selectors.js'
import { fmtClock, fmtDuration } from '../../utils/format.js'
import FloorPlan, { SeatLegend } from '../../components/FloorPlan.jsx'
import { Panel, SimTag } from '../../components/ui.jsx'

export default function StaffSeating() {
  const { state, act } = useStore()
  const now = useNow(1000)
  const [selectedId, setSelectedId] = useState(null)
  const seat = state.seats.find((s) => s.id === selectedId)
  const stats = seatStats(state)
  const overdue = overstayingSeats(state, now)
  const who = seat?.studentId ? studentById(state, seat.studentId) : null

  return (
    <>
      <div className="stat-strip">
        <span className="pill green">{stats.available} available</span>
        <span className="pill red">{stats.occupied} occupied ({stats.guests} simulated guests)</span>
        <span className="pill grey">{stats.unavailable} unavailable</span>
        <span className="pill orange">{overdue.length} over time</span>
      </div>
      <div className="grid-main-side">
        <Panel title="Seating management" subtitle="Click any seat to update it manually">
          <FloorPlan mode="staff" selectedSeatId={selectedId} onSeatClick={(s) => setSelectedId(s.id)} />
          <SeatLegend />
        </Panel>

        <div className="stack">
          <Panel title={seat ? `Seat ${seat.id} · table T${seat.table}` : 'Selected seat'}>
            {!seat && <p className="muted">Select a seat on the plan.</p>}
            {seat && (
              <>
                <div className="mini-stats two">
                  <div><span>Status</span><strong className={`text-${seat.status}`}>{seat.status}</strong></div>
                  <div><span>Occupant</span><strong>{who ? who.name : seat.status === 'occupied' ? 'Guest (sim)' : '–'}</strong></div>
                  <div><span>Since</span><strong>{seat.since ? fmtClock(seat.since) : '–'}</strong></div>
                  <div>
                    <span>Dining</span>
                    <strong>{seat.diningStart ? `${fmtDuration((now - seat.diningStart) / 1000)} / ${diningLimitMin(state, seat)}m` : '–'}</strong>
                  </div>
                </div>
                <div className="btn-col">
                  <button className="btn btn-green" disabled={seat.status === 'available'} onClick={() => act('SEAT_SET', { seatId: seat.id, status: 'available' })}>Release / mark available</button>
                  <button className="btn btn-red" disabled={seat.status === 'occupied'} onClick={() => act('SEAT_SET', { seatId: seat.id, status: 'occupied' })}>Mark occupied (walk-in)</button>
                  <button className="btn btn-ghost" disabled={seat.status === 'unavailable'} onClick={() => act('SEAT_SET', { seatId: seat.id, status: 'unavailable' })}>Mark unavailable (maintenance)</button>
                </div>
              </>
            )}
          </Panel>

          <Panel title={`Over dining time (${overdue.length})`}>
            {overdue.length === 0 && <p className="muted small">Nobody is over the time limit.</p>}
            <ul className="plain-list">
              {overdue.map((s) => (
                <li key={s.id}>
                  <span>
                    Seat {s.id} · {studentById(state, s.studentId)?.name} · {Math.floor((now - s.diningStart) / 60000)} min
                  </span>
                  <button className="btn btn-sm btn-ghost" onClick={() => act('SEAT_SET', { seatId: s.id, status: 'available' })}>Release</button>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Seat simulation" sim>
            <div className="btn-row">
              <button className="btn btn-sm btn-ghost" onClick={() => act('ZONE_ADJUST', { zone: 'dining', delta: 5 })}>5 guests sit</button>
              <button className="btn btn-sm btn-ghost" onClick={() => act('ZONE_ADJUST', { zone: 'dining', delta: -5 })}>5 guests leave</button>
            </div>
            <SimTag>Guests are anonymous simulated diners</SimTag>
          </Panel>
        </div>
      </div>
    </>
  )
}

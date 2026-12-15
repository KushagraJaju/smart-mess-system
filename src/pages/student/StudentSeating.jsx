import { useState } from 'react'
import { seatStats } from '../../state/selectors.js'
import FloorPlan, { SeatLegend } from '../../components/FloorPlan.jsx'
import { Panel } from '../../components/ui.jsx'
import { useMe } from './useMe.js'

export default function StudentSeating({ go }) {
  const { state, act, me, entry, seat } = useMe()
  const [picked, setPicked] = useState(null)
  const stats = seatStats(state)
  const pickedSeat = picked ? state.seats.find((s) => s.id === picked) : null

  const onSeatClick = (s) => {
    if (s.status === 'available') setPicked(s.id)
    else {
      // Let the system explain why: occupied, unavailable or already yours.
      setPicked(null)
      act('SEAT_SELECT', { studentId: me.id, seatId: s.id })
    }
  }

  const confirm = () => {
    act('SEAT_SELECT', { studentId: me.id, seatId: picked })
    setPicked(null)
  }

  return (
    <>
      <div className="stat-strip">
        <span className="pill green">{stats.available} available</span>
        <span className="pill red">{stats.occupied} occupied</span>
        <span className="pill grey">{stats.unavailable} unavailable</span>
        {seat && <span className="pill yellow">Your seat: {seat.id}</span>}
      </div>

      <div className="grid-main-side">
        <Panel title="Mess floor plan" subtitle="Tap a green seat to select it">
          <FloorPlan mode="student" onSeatClick={onSeatClick} selectedSeatId={picked} myStudentId={me.id} />
          <SeatLegend />
        </Panel>

        <Panel title="Seat selection">
          {!entry && <div className="stale-note">Scan in at the entrance first – seat booking needs an active entry.</div>}
          {pickedSeat && pickedSeat.status === 'available' ? (
            <div className="cta-box">
              <p>
                Seat <strong>{pickedSeat.id}</strong> at table <strong>T{pickedSeat.table}</strong>
              </p>
              <button className="btn btn-red btn-block" onClick={confirm}>Confirm seat {pickedSeat.id}</button>
              <button className="btn btn-ghost btn-block" onClick={() => setPicked(null)}>Cancel</button>
            </div>
          ) : seat ? (
            <div className="cta-box">
              <p>
                You are seated at <strong>seat {seat.id}</strong> (table T{seat.table}).
              </p>
              {seat.diningStart ? (
                <button className="btn btn-yellow btn-block" onClick={() => go('dining')}>View dining timer</button>
              ) : (
                <>
                  <button className="btn btn-red btn-block" onClick={() => { act('DINING_START', { studentId: me.id }); go('dining') }}>
                    ⏱ Start dining timer
                  </button>
                  <button className="btn btn-ghost btn-block" onClick={() => act('SEAT_LEAVE', { studentId: me.id })}>Release seat</button>
                  <p className="small muted">You can still tap another green seat to move.</p>
                </>
              )}
            </div>
          ) : (
            <p className="muted">No seat selected yet. Pick any green seat on the plan.</p>
          )}
          <p className="small muted">
            Each seat can only belong to one student. Tapping a red seat shows that it is already taken.
          </p>
        </Panel>
      </div>
    </>
  )
}

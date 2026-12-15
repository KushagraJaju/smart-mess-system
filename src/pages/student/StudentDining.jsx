import { useNow } from '../../state/store.jsx'
import { diningLimitMin } from '../../state/selectors.js'
import { fmtDuration } from '../../utils/format.js'
import { Ring } from '../../components/charts.jsx'
import { EmptyState, Panel } from '../../components/ui.jsx'
import { useMe } from './useMe.js'

export default function StudentDining({ go }) {
  const { state, act, me, seat } = useMe()
  const now = useNow(1000)
  const { config } = state

  if (!seat) {
    return (
      <Panel title="Dining session">
        <EmptyState icon="🪑" title="Select a seat first">
          The dining timer starts after you choose a seat.
          <div className="btn-row center">
            <button className="btn btn-red" onClick={() => go('seating')}>Choose a seat</button>
          </div>
        </EmptyState>
      </Panel>
    )
  }

  const limit = diningLimitMin(state, seat)
  const elapsedSec = seat.diningStart ? (now - seat.diningStart) / 1000 : 0
  const leftSec = limit * 60 - elapsedSec
  const over = seat.diningStart && leftSec < 0
  const color = over ? '#D62828' : leftSec < 5 * 60 && seat.diningStart ? '#F77F00' : '#198754'
  const extensionsLeft = config.maxExtensions - seat.extensions

  return (
    <div className="grid-2">
      <Panel title={`Dining session · Seat ${seat.id} (table T${seat.table})`}>
        <div className="timer-wrap">
          <Ring fraction={seat.diningStart ? elapsedSec / (limit * 60) : 0} color={color}>
            <div className="timer-big">{fmtDuration(elapsedSec)}</div>
            <div className="small muted">elapsed</div>
            <div className={`timer-left ${over ? 'text-red' : ''}`}>
              {!seat.diningStart ? `${limit} min session` : over ? `${fmtDuration(-leftSec)} over time` : `${fmtDuration(leftSec)} left`}
            </div>
          </Ring>
        </div>
        <div className="btn-row center">
          {!seat.diningStart && <button className="btn btn-red btn-lg" onClick={() => act('DINING_START', { studentId: me.id })}>▶ Start dining</button>}
          {seat.diningStart && (
            <>
              <button className="btn btn-yellow" disabled={extensionsLeft <= 0} onClick={() => act('DINING_EXTEND', { studentId: me.id })}>
                ➕ Request {config.extensionMin} more min ({extensionsLeft} left)
              </button>
              <button className="btn btn-green" onClick={() => act('DINING_FINISH', { studentId: me.id })}>✔ Finish & release seat</button>
            </>
          )}
        </div>
        {over && <div className="stale-note">You are over the dining time. Please finish soon so others can sit – staff can see this seat as over time.</div>}
      </Panel>

      <Panel title="How the dining timer works">
        <ul className="info-list">
          <li>Each student gets <strong>{config.diningLimitMin} minutes</strong> at a seat during busy hours.</li>
          <li>You can request <strong>+{config.extensionMin} min</strong> up to {config.maxExtensions} times.</li>
          <li>When you finish, your seat turns green on everyone's floor plan.</li>
          <li>The timer is saved, so it keeps running even if you refresh the page.</li>
        </ul>
        <div className="mini-stats two">
          <div><span>Extra time used</span><strong>{seat.extraMin} min</strong></div>
          <div><span>Your time limit</span><strong>{limit} min</strong></div>
        </div>
      </Panel>
    </div>
  )
}

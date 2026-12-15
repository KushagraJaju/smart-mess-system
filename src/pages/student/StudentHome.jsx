import { useNow } from '../../state/store.jsx'
import { entranceStats, getMealPeriod, getOccupancy, getZones, queuePosition, queueWaitMin, seatStats } from '../../state/selectors.js'
import { fmtClock, fmtDuration, fmtWait } from '../../utils/format.js'
import { Announcement, CrowdBadge, Panel, StatCard, ZoneGrid } from '../../components/ui.jsx'
import { useMe } from './useMe.js'

export default function StudentHome({ go }) {
  const { state, me, entry, ticket, seat } = useMe()
  const now = useNow(1000)
  const meal = getMealPeriod(now, state.config.mealOverride)
  const occ = getOccupancy(state)
  const ent = entranceStats(state)
  const seats = seatStats(state)
  const zones = getZones(state)
  const generalWait = queueWaitMin(state)

  return (
    <>
      <Announcement />
      <div className="hero">
        <div>
          <h2>Hi {me.name.split(' ')[0]} 👋</h2>
          <p>
            {meal.open ? `${meal.name} is being served (${meal.range}).` : `The mess is between meals. ${meal.range}.`}{' '}
            {occ.level.key === 'low' || occ.level.key === 'moderate' ? 'Good time to come in!' : 'It is busy right now – check the zones below.'}
          </p>
        </div>
        <div className="hero-badge">
          <span className="small">Mess crowd</span>
          <CrowdBadge level={occ.level} />
        </div>
      </div>

      <div className="stat-grid">
        <StatCard icon="🏠" label="Mess occupancy" value={`${occ.count}/${occ.capacity}`} sub={`${occ.pct}% full`} tone="red" badge={<CrowdBadge level={occ.level} />} />
        <StatCard icon="🚪" label="Entrance status" value={`${ent.waiting} waiting`} sub={`Gate wait ${fmtWait(ent.waitMin)}`} tone="orange" badge={<CrowdBadge level={ent.level} />} />
        <StatCard icon="⏳" label="Queue waiting time" value={fmtWait(generalWait)} sub={`${zones[1].count} people in queue`} tone="yellow" />
        <StatCard icon="🪑" label="Available seats" value={seats.available} sub={`of ${seats.total} seats`} tone="green" />
        <StatCard icon="🍽" label="Current meal period" value={meal.name} sub={meal.range} tone="dark" />
      </div>

      <div className="grid-2">
        <Panel title="My mess status">
          <ul className="status-list">
            <li>
              <span>Entry</span>
              {entry ? <strong className="text-green">Inside since {fmtClock(entry.since)}</strong> : <strong className="muted">Not checked in</strong>}
              <button className="btn btn-sm btn-ghost" onClick={() => go('entry')}>{entry ? 'View pass' : 'Scan in'}</button>
            </li>
            <li>
              <span>Queue</span>
              {ticket ? (
                <strong>
                  #{ticket.no} · {ticket.status === 'serving' ? 'at counter now' : `position ${queuePosition(state, ticket)}, ${fmtWait(queueWaitMin(state, ticket))}`}
                </strong>
              ) : (
                <strong className="muted">No active ticket</strong>
              )}
              <button className="btn btn-sm btn-ghost" onClick={() => go('queue')}>{ticket ? 'Track' : 'Join queue'}</button>
            </li>
            <li>
              <span>Seat</span>
              {seat ? <strong>Seat {seat.id} (table {seat.table})</strong> : <strong className="muted">No seat selected</strong>}
              <button className="btn btn-sm btn-ghost" onClick={() => go('seating')}>{seat ? 'View' : 'Choose seat'}</button>
            </li>
            <li>
              <span>Dining</span>
              {seat?.diningStart ? <strong>{fmtDuration((now - seat.diningStart) / 1000)} elapsed</strong> : <strong className="muted">Not started</strong>}
              <button className="btn btn-sm btn-ghost" onClick={() => go('dining')}>Timer</button>
            </li>
          </ul>
        </Panel>

        <Panel title="Quick actions">
          <div className="quick-grid">
            <button className="quick" onClick={() => go('entry')}>🎫<span>Entry pass</span></button>
            <button className="quick" onClick={() => go('queue')}>🧾<span>Queue registration</span></button>
            <button className="quick" onClick={() => go('seating')}>🪑<span>Seat selection</span></button>
            <button className="quick" onClick={() => go('dining')}>⏱️<span>Dining timer</span></button>
            <button className="quick" onClick={() => go('crowd')}>📊<span>Crowd status</span></button>
            <button className="quick" onClick={() => go('feedback')}>💬<span>Give feedback</span></button>
          </div>
        </Panel>
      </div>

      <h3 className="section-title">Live zone status</h3>
      <ZoneGrid zones={zones} />
    </>
  )
}

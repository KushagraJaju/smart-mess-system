import { useStore } from '../../state/store.jsx'
import { entranceStats, getOccupancy, getZones, openCounters, queueStats, queueWaitMin, seatStats } from '../../state/selectors.js'
import { fmtWait } from '../../utils/format.js'
import { AlertList, EntrancePanel, OccupancyCard } from '../../components/monitors.jsx'
import { CrowdBadge, Panel, StatCard, ZoneGrid } from '../../components/ui.jsx'

export default function StaffOverview({ go }) {
  const { state } = useStore()
  const occ = getOccupancy(state)
  const q = queueStats(state)
  const seats = seatStats(state)
  const ent = entranceStats(state)

  return (
    <>
      <div className="stat-grid">
        <StatCard icon="🏠" label="Inside the mess" value={occ.count} sub={`${occ.named} verified students`} tone="red" badge={<CrowdBadge level={occ.level} />} />
        <StatCard icon="🚪" label="Waiting at gate" value={ent.waiting} sub={`⬇ ${ent.incoming} in · ⬆ ${ent.outgoing} out`} tone="orange" badge={<CrowdBadge level={ent.level} />} />
        <StatCard icon="🧾" label="Active queue tickets" value={q.active} sub={`${q.registered} to verify · wait ${fmtWait(queueWaitMin(state))}`} tone="yellow" />
        <StatCard icon="🪑" label="Free seats" value={`${seats.available}/${seats.total}`} sub={`${seats.unavailable} unavailable`} tone="green" />
        <StatCard icon="🍛" label="Open counters" value={`${openCounters(state).length}/${state.counters.length}`} sub={`${q.served} served today`} tone="dark" />
      </div>

      <OccupancyCard />

      <div className="grid-2">
        <AlertList limit={5} />
        <Panel title="Shortcuts">
          <div className="quick-grid">
            <button className="quick" onClick={() => go('gate')}>🛂<span>Verify students</span></button>
            <button className="quick" onClick={() => go('queue')}>🍛<span>Run the queue</span></button>
            <button className="quick" onClick={() => go('seating')}>🪑<span>Manage seats</span></button>
            <button className="quick" onClick={() => go('crowd')}>📊<span>Simulate crowd</span></button>
            <button className="quick" onClick={() => go('alerts')}>🚨<span>Corrections</span></button>
          </div>
        </Panel>
      </div>

      <h3 className="section-title">Zone-wise occupancy</h3>
      <ZoneGrid zones={getZones(state)} />
      <EntrancePanel />
    </>
  )
}

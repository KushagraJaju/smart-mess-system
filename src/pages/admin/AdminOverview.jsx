import { useStore } from '../../state/store.jsx'
import { entranceStats, getOccupancy, getZones, queueStats, seatStats } from '../../state/selectors.js'
import { average, fmtWait } from '../../utils/format.js'
import { BarChart, Donut, LineChart } from '../../components/charts.jsx'
import { ActivityLog, AlertList, OccupancyCard } from '../../components/monitors.jsx'
import { CrowdBadge, Panel, SimTag, StatCard, ZoneGrid } from '../../components/ui.jsx'
import { FeedbackSummary } from '../../components/Feedback.jsx'

export default function AdminOverview() {
  const { state } = useStore()
  const occ = getOccupancy(state)
  const seats = seatStats(state)
  const q = queueStats(state)
  const ent = entranceStats(state)
  const zones = getZones(state)

  const hours = []
  for (let h = 7; h <= 22; h++) hours.push({ label: `${h}`, value: state.stats.entriesByHour[h] || 0 })
  const thisHour = String(new Date().getHours())
  const hist = state.history

  return (
    <>
      <div className="stat-grid">
        <StatCard icon="👥" label="Registered demo students" value={state.students.length} sub={`${state.students.filter((s) => s.mealPlan !== 'Active').length} with expired plans`} tone="dark" />
        <StatCard icon="🏠" label="Current occupancy" value={`${occ.count}/${occ.capacity}`} sub={`${occ.pct}% · ${occ.named} verified`} tone="red" badge={<CrowdBadge level={occ.level} />} />
        <StatCard icon="🪑" label="Seats available" value={seats.available} sub={`${seats.occupied} occupied · ${seats.unavailable} unavailable`} tone="green" />
        <StatCard icon="🧾" label="Queue" value={`${q.active} active`} sub={`${q.served} served · avg wait ${q.avgWait.toFixed(1)} min`} tone="yellow" />
        <StatCard icon="🚪" label="Entrance" value={`${ent.waiting} waiting`} sub={`gate wait ${fmtWait(ent.waitMin)}`} tone="orange" badge={<CrowdBadge level={ent.level} />} />
      </div>

      <OccupancyCard />

      <div className="grid-3">
        <Panel title="Seat usage">
          <Donut
            parts={[
              { label: 'Available', value: seats.available, color: '#198754' },
              { label: 'Students', value: seats.occupied - seats.guests, color: '#D62828' },
              { label: 'Sim. guests', value: seats.guests, color: '#F77F00' },
              { label: 'Unavailable', value: seats.unavailable, color: '#9a9a9a' },
            ]}
            center={{ value: `${Math.round((seats.occupied / Math.max(1, seats.total)) * 100)}%`, label: 'in use' }}
          />
        </Panel>
        <Panel title="Queue statistics">
          <div className="mini-stats two">
            <div><span>Awaiting verification</span><strong>{q.registered}</strong></div>
            <div><span>Verified, waiting</span><strong>{q.verified}</strong></div>
            <div><span>At counters</span><strong>{q.serving}</strong></div>
            <div><span>Simulated in queue</span><strong>{q.simulated}</strong></div>
            <div><span>Served today</span><strong>{q.served}</strong></div>
            <div><span>Cancelled</span><strong>{q.cancelled}</strong></div>
            <div><span>Avg queue wait</span><strong>{q.avgWait.toFixed(1)} min</strong></div>
            <div><span>Avg dining time</span><strong>{average(state.stats.diningDurations).toFixed(1)} min</strong></div>
          </div>
        </Panel>
        <Panel title="Zone occupancy (%)">
          <BarChart data={zones.map((z) => ({ label: z.code, value: z.pct }))} unit="%" height={170} />
        </Panel>
      </div>

      <div className="grid-2">
        <Panel title="Entries per hour" actions={<SimTag>seeded history + live scans</SimTag>}>
          <BarChart data={hours} highlight={thisHour} height={180} />
          <p className="small muted">Highlighted bar = current hour. Every successful entry adds to it.</p>
        </Panel>
        <Panel title="Live occupancy trend" subtitle="Sampled every 15 seconds">
          <LineChart
            series={[
              { name: 'Inside mess', color: '#D62828', values: hist.map((h) => h.occupancy) },
              { name: 'In queue', color: '#FFC72C', values: hist.map((h) => h.queue) },
              { name: 'At entrance', color: '#F77F00', values: hist.map((h) => h.entrance) },
            ]}
          />
        </Panel>
      </div>

      <h3 className="section-title">Zone-wise occupancy (Z01–Z04)</h3>
      <ZoneGrid zones={zones} />

      <h3 className="section-title">Student feedback</h3>
      <FeedbackSummary compact />

      <div className="grid-2">
        <AlertList limit={6} />
        <ActivityLog limit={10} />
      </div>
    </>
  )
}

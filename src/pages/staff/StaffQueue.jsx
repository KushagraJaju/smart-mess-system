import { useStore, useNow } from '../../state/store.jsx'
import { ACTIVE_TICKET, openCounters, queueStats, queueWaitMin, studentById } from '../../state/selectors.js'
import { fmtWait, minutesSince } from '../../utils/format.js'
import { Panel, SimTag, StatCard } from '../../components/ui.jsx'

const STATUS_LABEL = { registered: 'Awaiting verification', verified: 'Verified – waiting', serving: 'At counter', served: 'Food collected', cancelled: 'Cancelled' }

export default function StaffQueue() {
  const { state, act } = useStore()
  const now = useNow(5000)
  const q = queueStats(state)
  const active = state.tickets.filter((t) => ACTIVE_TICKET.includes(t.status)).sort((a, b) => a.no - b.no)
  const recent = state.tickets.filter((t) => !ACTIVE_TICKET.includes(t.status)).slice(-6).reverse()

  return (
    <>
      <div className="stat-grid">
        <StatCard icon="🧾" label="Active tickets" value={q.active} sub={`${q.registered} awaiting verification`} tone="yellow" />
        <StatCard icon="🍛" label="At counters" value={q.serving} sub={`${openCounters(state).length} counters open`} tone="orange" />
        <StatCard icon="⏳" label="Wait for new joiners" value={fmtWait(queueWaitMin(state))} sub={`avg past wait ${q.avgWait.toFixed(1)} min`} tone="red" />
        <StatCard icon="✔" label="Served today" value={q.served} sub={`${q.cancelled} cancelled`} tone="green" />
      </div>

      <div className="grid-main-side">
        <Panel
          title="Queue registrations"
          actions={
            <>
              <button className="btn btn-sm btn-yellow" onClick={() => act('QUEUE_VERIFY_ALL')}>Verify all</button>
              <button className="btn btn-sm btn-red" onClick={() => act('QUEUE_SERVE')}>Serve next ▶</button>
            </>
          }
        >
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>#</th><th>Student</th><th>Status</th><th>Waiting</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {active.map((t) => (
                  <tr key={t.no}>
                    <td><strong>#{t.no}</strong></td>
                    <td>{studentById(state, t.studentId)?.name}</td>
                    <td>
                      <span className={`status-pill st-${t.status}`}>{STATUS_LABEL[t.status]}</span>
                      {t.counterId && <div className="small muted">Counter {t.counterId}</div>}
                    </td>
                    <td>{minutesSince(t.createdAt, now)} min</td>
                    <td className="actions">
                      {t.status === 'registered' && <button className="btn btn-sm btn-yellow" onClick={() => act('QUEUE_VERIFY', { no: t.no })}>Verify</button>}
                      {t.status === 'verified' && <button className="btn btn-sm btn-red" onClick={() => act('QUEUE_SERVE', { no: t.no })}>Call to counter</button>}
                      {t.status === 'serving' && <button className="btn btn-sm btn-green" onClick={() => act('QUEUE_COMPLETE', { no: t.no })}>Food collected</button>}
                      <button className="btn btn-sm btn-ghost" onClick={() => act('QUEUE_CANCEL', { no: t.no })}>Cancel</button>
                    </td>
                  </tr>
                ))}
                {active.length === 0 && <tr><td colSpan="5" className="muted">No active registrations. Students register from their Food Queue page.</td></tr>}
              </tbody>
            </table>
          </div>
          {recent.length > 0 && (
            <>
              <h4>Recently completed</h4>
              <div className="chip-row">
                {recent.map((t) => (
                  <span key={t.no} className={`status-pill st-${t.status}`}>#{t.no} {studentById(state, t.studentId)?.name.split(' ')[0]} · {STATUS_LABEL[t.status]}</span>
                ))}
              </div>
            </>
          )}
        </Panel>

        <div className="stack">
          <Panel title="Food counters">
            {state.counters.map((c) => (
              <div key={c.id} className={`counter-row ${c.status}`}>
                <div className="grow">
                  <strong>{c.name}</strong> <span className="muted small">{c.menu}</span>
                  <div className="small">{c.ticketNo ? `Serving #${c.ticketNo}` : c.status === 'open' ? 'Free – ready for next' : c.status === 'restocking' ? 'Restocking food' : 'Closed'}</div>
                </div>
                <div className="segmented small-seg">
                  {['open', 'restocking', 'closed'].map((st) => (
                    <button key={st} className={c.status === st ? 'active' : ''} onClick={() => act('COUNTER_SET', { id: c.id, status: st })}>
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </Panel>

          <Panel title="Simulated crowd at counters" sim>
            <div className="mini-stats two">
              <div><span>In queue area</span><strong>{state.anon.queue}</strong></div>
              <div><span>At food counters</span><strong>{state.anon.food}</strong></div>
            </div>
            <div className="btn-row">
              <button className="btn btn-sm btn-ghost" onClick={() => act('ZONE_ADJUST', { zone: 'queue', delta: 5 })}>+5 join queue</button>
              <button className="btn btn-sm btn-ghost" onClick={() => act('SIM_FLOW', { step: 'serve', n: 5 })}>Serve 5</button>
              <button className="btn btn-sm btn-ghost" onClick={() => act('SIM_FLOW', { step: 'seat', n: 5 })}>5 collect food & sit</button>
            </div>
            <SimTag>Anonymous people, not real students</SimTag>
          </Panel>
        </div>
      </div>
    </>
  )
}

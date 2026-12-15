import { useNow } from '../../state/store.jsx'
import { openCounters, queuePosition, queueWaitMin } from '../../state/selectors.js'
import { fmtClock, fmtWait, minutesSince } from '../../utils/format.js'
import { EmptyState, Panel } from '../../components/ui.jsx'
import { useMe } from './useMe.js'

const STEPS = [
  { id: 'registered', label: 'Registered' },
  { id: 'verified', label: 'Verified by staff' },
  { id: 'serving', label: 'At food counter' },
  { id: 'served', label: 'Food collected' },
]

export default function StudentQueue({ go }) {
  const { state, act, me, entry, ticket, lastTicket } = useMe()
  const now = useNow(5000)
  const shown = ticket || lastTicket
  const counters = openCounters(state)
  const queueSize = state.tickets.filter((t) => t.status === 'registered' || t.status === 'verified').length + state.anon.queue
  const stepIndex = shown ? STEPS.findIndex((s) => s.id === shown.status) : -1
  const counter = shown?.counterId ? state.counters.find((c) => c.id === shown.counterId) : null

  return (
    <div className="grid-2">
      <Panel title="Food queue">
        <div className="mini-stats">
          <div><span>People in queue</span><strong>{queueSize}</strong></div>
          <div><span>Open counters</span><strong>{counters.length} / {state.counters.length}</strong></div>
          <div><span>Est. wait if you join now</span><strong>{fmtWait(queueWaitMin(state))}</strong></div>
          <div><span>Next number</span><strong>#{state.nextTicket}</strong></div>
        </div>

        {!ticket && (
          <div className="cta-box">
            {entry ? (
              <>
                <p>Register to get a queue number. Staff will verify it before you are called to a counter.</p>
                <button className="btn btn-red btn-lg" onClick={() => act('QUEUE_REGISTER', { studentId: me.id })}>🧾 Register for queue</button>
              </>
            ) : (
              <>
                <p>You need to scan in at the entrance before you can join the queue.</p>
                <div className="btn-row center">
                  <button className="btn btn-yellow" onClick={() => act('SCAN_ENTRY', { studentId: me.id, method: 'QR' })}>📱 Simulate entry scan</button>
                  <button className="btn btn-ghost" onClick={() => act('QUEUE_REGISTER', { studentId: me.id })}>Try registering anyway</button>
                </div>
              </>
            )}
          </div>
        )}

        <h4>Counters</h4>
        <div className="counter-mini">
          {state.counters.map((c) => (
            <div key={c.id} className={`counter-chip ${c.status}`}>
              <strong>{c.name}</strong>
              <span>{c.menu}</span>
              <em>{c.status === 'open' ? (c.ticketNo ? `Serving #${c.ticketNo}` : 'Free') : c.status}</em>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="My queue ticket">
        {!shown && <EmptyState icon="🧾" title="No queue number yet">Register on the left to get one.</EmptyState>}
        {shown && (
          <>
            <div className={`ticket ticket-${shown.status}`}>
              <div className="ticket-label">Queue number</div>
              <div className="ticket-no">#{shown.no}</div>
              <div className="ticket-sub">
                Registered {fmtClock(shown.createdAt)} · {minutesSince(shown.createdAt, now)} min ago
              </div>
            </div>

            {shown.status === 'cancelled' ? (
              <div className="stale-note">This ticket was cancelled. You can register again.</div>
            ) : (
              <ol className="stepper">
                {STEPS.map((s, i) => (
                  <li key={s.id} className={i < stepIndex ? 'done' : i === stepIndex ? 'current' : ''}>
                    {s.label}
                  </li>
                ))}
              </ol>
            )}

            {ticket && ticket.status !== 'serving' && (
              <div className="mini-stats two">
                <div><span>Your position</span><strong>{queuePosition(state, ticket)}</strong></div>
                <div><span>Estimated wait</span><strong>{fmtWait(queueWaitMin(state, ticket))}</strong></div>
              </div>
            )}
            {ticket?.status === 'serving' && counter && (
              <div className="call-box">🔔 Please go to <strong>{counter.name}</strong> ({counter.menu}) now!</div>
            )}
            {shown.status === 'served' && (
              <div className="call-box green">
                ✔ Food collected. Enjoy your meal!
                <button className="btn btn-sm btn-green" onClick={() => go('seating')}>Choose a seat →</button>
              </div>
            )}

            <div className="btn-row">
              {ticket && <button className="btn btn-ghost" onClick={() => act('QUEUE_CANCEL', { no: ticket.no })}>Cancel my queue entry</button>}
              {!ticket && entry && <button className="btn btn-red" onClick={() => act('QUEUE_REGISTER', { studentId: me.id })}>Register again</button>}
            </div>
            {ticket?.status === 'registered' && <p className="small muted">Tip: switch to the Staff view → Queue & Counters to verify and serve this ticket.</p>}
          </>
        )}
      </Panel>
    </div>
  )
}

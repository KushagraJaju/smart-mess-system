// ---------------------------------------------------------------
// Monitoring widgets shared by staff, admin and student screens.
// ---------------------------------------------------------------
import { useStore, useNow } from '../state/store.jsx'
import { entranceStats, getAlerts, getOccupancy } from '../state/selectors.js'
import { fmtClockSec, fmtWait } from '../utils/format.js'
import { CapacityBar, CrowdBadge, Panel, SimTag } from './ui.jsx'

export function OccupancyCard() {
  const { state } = useStore()
  const occ = getOccupancy(state)
  return (
    <div className={`occupancy-card border-${occ.level.key}`}>
      <div className="occ-left">
        <div className="muted small">Overall mess occupancy</div>
        <div className="occ-big">
          {occ.count}
          <span> / {occ.capacity}</span>
        </div>
        <div className="small muted">
          {occ.named} verified students · {occ.simulated} simulated crowd
        </div>
      </div>
      <div className="occ-right">
        <CrowdBadge level={occ.level} />
        <div className="occ-pct">{occ.pct}%</div>
      </div>
      <CapacityBar pct={occ.pct} level={occ.level} />
    </div>
  )
}

export function EntrancePanel({ controls = false }) {
  const { state, act } = useStore()
  const e = entranceStats(state)
  return (
    <Panel
      title="Entrance congestion"
      subtitle={`${e.lanes} verification lane${e.lanes === 1 ? '' : 's'} active${e.lanes === 0 ? ' (manual checks only)' : ''}`}
      actions={<CrowdBadge level={e.level} />}
    >
      <div className="mini-stats">
        <div><span>Incoming</span><strong>⬇ {e.incoming}</strong></div>
        <div><span>Outgoing</span><strong>⬆ {e.outgoing}</strong></div>
        <div><span>Waiting for verification</span><strong>{e.waiting}</strong></div>
        <div><span>Est. gate wait</span><strong>{fmtWait(e.waitMin)}</strong></div>
      </div>
      <div className="row-between small muted">
        <span>Entrance queue length: {e.waiting} / {state.config.zoneCapacity.entrance}</span>
        <span>{e.pct}%</span>
      </div>
      <CapacityBar pct={e.pct} level={e.level} />
      {e.stale && <div className="stale-note">⚠ Entrance camera offline – showing last known count</div>}
      {controls && (
        <div className="sim-box">
          <div className="sim-box-title">
            Entrance simulation <SimTag />
          </div>
          <div className="btn-row">
            <button className="btn btn-sm btn-ghost" onClick={() => act('ZONE_ADJUST', { zone: 'entrance', delta: 5 })}>+5 arriving</button>
            <button className="btn btn-sm btn-ghost" onClick={() => act('ZONE_ADJUST', { zone: 'entrance', delta: -5 })}>−5 leave line</button>
            <button className="btn btn-sm btn-orange" onClick={() => act('ZONE_ADJUST', { zone: 'entrance', delta: 20 })}>Congestion surge +20</button>
            <button className="btn btn-sm btn-green" onClick={() => act('SIM_FLOW', { step: 'admit', n: 5 })}>Verify & admit 5</button>
          </div>
        </div>
      )}
    </Panel>
  )
}

export function AlertList({ limit }) {
  const { state } = useStore()
  const now = useNow(5000)
  const alerts = getAlerts(state, now)
  const shown = limit ? alerts.slice(0, limit) : alerts
  return (
    <Panel title={`Alerts (${alerts.length})`} subtitle="Generated live from the current mess data">
      {shown.length === 0 && <div className="ok-note">✔ All clear. No alerts right now.</div>}
      <ul className="alert-list">
        {shown.map((a) => (
          <li key={a.id} className={`alert alert-${a.level}`}>
            <strong>{a.level === 'danger' ? '⛔' : '⚠'} {a.title}</strong>
            <span>{a.detail}</span>
          </li>
        ))}
      </ul>
      {limit && alerts.length > limit && <div className="small muted">+{alerts.length - limit} more on the Alerts page</div>}
    </Panel>
  )
}

const KIND_ICON = { ok: '✔', warn: '⚠', info: '•', sim: '🎲', system: '⚙' }

export function ActivityLog({ limit = 12, title = 'Recent activity' }) {
  const { state } = useStore()
  return (
    <Panel title={title}>
      <ul className="log-list">
        {state.log.slice(0, limit).map((l) => (
          <li key={l.id} className={`log-${l.kind}`}>
            <span className="log-time">{fmtClockSec(l.t)}</span>
            <span className="log-icon">{KIND_ICON[l.kind] || '•'}</span>
            <span>{l.text}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

const SENSORS = [
  { id: 'qr', name: 'QR code scanner', effect: 'QR entry scans fail' },
  { id: 'rfid', name: 'RFID card reader', effect: 'RFID taps fail' },
  { id: 'entranceCam', name: 'Entrance people-counter camera', effect: 'Entrance count freezes' },
  { id: 'seatSensors', name: 'Seat occupancy sensors', effect: 'Seats updated manually' },
]

export function SensorPanel() {
  const { state, act } = useStore()
  return (
    <Panel title="Hardware & sensors" sim subtitle="Simulate a device failure and see how the system reacts">
      <div className="sensor-list">
        {SENSORS.map((s) => {
          const online = state.sensors[s.id] === 'online'
          return (
            <div key={s.id} className="sensor-row">
              <span className={`dot ${online ? 'dot-green' : 'dot-red'}`} />
              <div className="grow">
                <div>{s.name}</div>
                <div className="small muted">{online ? 'Online' : `Offline – ${s.effect}`}</div>
              </div>
              <button
                className={`btn btn-sm ${online ? 'btn-ghost' : 'btn-green'}`}
                onClick={() => act('SENSOR_SET', { sensor: s.id, status: online ? 'offline' : 'online' })}
              >
                {online ? 'Simulate failure' : 'Restore'}
              </button>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

export function CrowdSimControls() {
  const { act, autoSim, setAutoSim } = useStore()
  return (
    <Panel title="Crowd simulation" sim subtitle="Move simulated people through the mess: gate → queue → counters → seats → exit">
      <div className="btn-row">
        <button className="btn btn-red" onClick={() => act('CROWD_PRESET', { preset: 'rush' })}>🔥 Rush hour</button>
        <button className="btn btn-ghost" onClick={() => act('CROWD_PRESET', { preset: 'calm' })}>😌 Calm period</button>
        <button className="btn btn-ghost" onClick={() => act('CROWD_PRESET', { preset: 'clear' })}>🧹 Clear simulated crowd</button>
      </div>
      <div className="flow-steps">
        <button className="btn btn-sm btn-ghost" onClick={() => act('SIM_FLOW', { step: 'arrive', n: 5 })}>1. 5 arrive at gate</button>
        <button className="btn btn-sm btn-ghost" onClick={() => act('SIM_FLOW', { step: 'admit', n: 5 })}>2. Admit 5 to queue</button>
        <button className="btn btn-sm btn-ghost" onClick={() => act('SIM_FLOW', { step: 'serve', n: 5 })}>3. Serve 5 at counters</button>
        <button className="btn btn-sm btn-ghost" onClick={() => act('SIM_FLOW', { step: 'seat', n: 5 })}>4. Seat 5 diners</button>
        <button className="btn btn-sm btn-ghost" onClick={() => act('SIM_FLOW', { step: 'leave', n: 5 })}>5. 5 diners leave</button>
      </div>
      <label className="toggle">
        <input type="checkbox" checked={autoSim} onChange={(e) => setAutoSim(e.target.checked)} />
        <span>Auto-simulate live crowd movement (every 3 s)</span>
      </label>
    </Panel>
  )
}

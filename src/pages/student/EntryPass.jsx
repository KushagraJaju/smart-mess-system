import { useState } from 'react'
import { fmtClock, fmtClockSec } from '../../utils/format.js'
import { QrPattern } from '../../components/charts.jsx'
import { Panel, SimTag } from '../../components/ui.jsx'
import { useMe } from './useMe.js'
import Picker from '../../components/Picker.jsx'

const FAIL_REASONS = ['QR code blurred / unreadable', 'RFID card not detected', 'Wrong mess / hostel', 'Card reported lost']

export default function EntryPass() {
  const { state, act, me, entry } = useMe()
  const [reason, setReason] = useState(FAIL_REASONS[0])
  const myScans = state.scans.filter((s) => s.studentId === me.id).slice(0, 8)

  return (
    <div className="grid-2">
      <Panel title="My digital mess pass">
        <div className="pass">
          <QrPattern text={me.qr} size={170} />
          <div className="pass-info">
            <div className="pass-name">{me.name}</div>
            <div className="muted">{me.roll} · {me.dept} · {me.hostel}</div>
            <div className="pass-row"><span>QR code</span><code>{me.qr}</code></div>
            <div className="pass-row"><span>RFID card</span><code>{me.rfid}</code></div>
            <div className="pass-row">
              <span>Meal plan</span>
              <strong className={me.mealPlan === 'Active' ? 'text-green' : 'text-red'}>{me.mealPlan}</strong>
            </div>
            <div className={`pass-state ${entry ? 'inside' : 'outside'}`}>
              {entry ? `✔ Inside the mess since ${fmtClock(entry.since)} (${entry.method})` : 'Not inside the mess'}
            </div>
          </div>
        </div>
        <p className="small muted">The QR pattern is a demo drawing, not a real scannable code.</p>
      </Panel>

      <Panel title="Gate scanner" sim subtitle="Pretend you are at the mess entrance">
        <div className="btn-col">
          <button className="btn btn-red" onClick={() => act('SCAN_ENTRY', { studentId: me.id, method: 'QR' })}>📱 Scan QR at entry gate</button>
          <button className="btn btn-yellow" onClick={() => act('SCAN_ENTRY', { studentId: me.id, method: 'RFID' })}>💳 Tap RFID card at entry</button>
          <div className="fail-row">
            <Picker ariaLabel="Failure reason" value={reason} onChange={setReason} options={FAIL_REASONS.map((r) => ({ value: r, label: r }))} />
            <button className="btn btn-ghost" onClick={() => act('SCAN_ENTRY', { studentId: me.id, method: 'QR', failReason: reason })}>✖ Simulate failed scan</button>
          </div>
          <button className="btn btn-dark" onClick={() => act('SCAN_EXIT', { studentId: me.id, method: 'QR' })}>🚶 Scan out at exit</button>
        </div>
        <p className="small muted">
          Try scanning in twice: the second scan is blocked as a duplicate entry. Exiting releases your seat and any queue ticket.
        </p>

        <h4>My recent scans</h4>
        {myScans.length === 0 && <p className="muted small">No scans yet.</p>}
        <ul className="scan-list">
          {myScans.map((s) => (
            <li key={s.id} className={s.ok ? 'ok' : 'bad'}>
              <span>{fmtClockSec(s.t)}</span>
              <span>{s.dir === 'in' ? 'Entry' : 'Exit'} · {s.method}</span>
              <span>{s.ok ? '✔ Verified' : `✖ ${s.reason}`}</span>
            </li>
          ))}
        </ul>
        <SimTag>Scans are simulated – no camera or card reader is used</SimTag>
      </Panel>
    </div>
  )
}

import { useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { activeTicketOf, seatOf, studentById } from '../../state/selectors.js'
import { fmtClock, fmtClockSec } from '../../utils/format.js'
import { EntrancePanel } from '../../components/monitors.jsx'
import { Panel, SimTag } from '../../components/ui.jsx'
import Picker from '../../components/Picker.jsx'

const FAIL_REASONS = ['QR code blurred / unreadable', 'RFID card not detected', 'Card reported lost', 'Wrong mess / hostel']

export default function StaffGate() {
  const { state, act } = useStore()
  const [studentId, setStudentId] = useState(state.students[0].id)
  const [method, setMethod] = useState('QR')
  const [reason, setReason] = useState(FAIL_REASONS[0])
  const selected = studentById(state, studentId)
  const insideIds = Object.keys(state.inside).sort((a, b) => state.inside[b].since - state.inside[a].since)

  const pickNext = () => {
    const outside = state.students.filter((s) => !state.inside[s.id])
    if (outside.length) setStudentId(outside[Math.floor(Math.random() * outside.length)].id)
  }

  return (
    <>
      <div className="grid-2">
        <Panel title="Scan simulator" sim subtitle="Simulates the QR scanner and RFID reader at the gate">
          <div className="field">
            <span>Student at the gate</span>
            <div className="input-row">
              <Picker
                ariaLabel="Student at the gate"
                searchable
                value={studentId}
                onChange={setStudentId}
                options={state.students.map((s) => ({
                  value: s.id,
                  label: `${s.name} · ${s.roll}`,
                  hint: s.mealPlan !== 'Active' ? 'plan expired' : state.inside[s.id] ? 'inside' : '',
                  tone: s.mealPlan !== 'Active' ? 'red' : 'green',
                }))}
              />
              <button className="btn btn-ghost" onClick={pickNext} title="Pick a random student who is outside">Next in line</button>
            </div>
          </div>
          <div className="segmented">
            {['QR', 'RFID'].map((m) => (
              <button key={m} className={method === m ? 'active' : ''} onClick={() => setMethod(m)}>
                {m === 'QR' ? '📱 QR code' : '💳 RFID card'} <small className={`chip ${state.sensors[m.toLowerCase()]}`}>{state.sensors[m.toLowerCase()]}</small>
              </button>
            ))}
          </div>

          <div className="selected-student">
            <strong>{selected.name}</strong> · {selected.roll} · plan{' '}
            <span className={selected.mealPlan === 'Active' ? 'text-green' : 'text-red'}>{selected.mealPlan}</span> ·{' '}
            {state.inside[selected.id] ? <span className="text-green">inside since {fmtClock(state.inside[selected.id].since)}</span> : 'outside'}
          </div>

          <div className="btn-grid">
            <button className="btn btn-green" onClick={() => act('SCAN_ENTRY', { studentId, method })}>✔ Successful entry scan</button>
            <button className="btn btn-dark" onClick={() => act('SCAN_EXIT', { studentId, method })}>⬆ Exit scan</button>
            <button className="btn btn-yellow" onClick={() => act('SCAN_ENTRY', { studentId, method: 'Manual' })}>🧑‍💼 Manual verification</button>
            <div className="fail-row">
              <Picker ariaLabel="Failure reason" value={reason} onChange={setReason} options={FAIL_REASONS.map((r) => ({ value: r, label: r }))} />
              <button className="btn btn-red" onClick={() => act('SCAN_ENTRY', { studentId, method, failReason: reason })}>✖ Failed scan</button>
            </div>
          </div>
          <p className="small muted">
            "Successful" still runs every check: expired meal plans, offline readers and duplicate entries are rejected automatically.
          </p>
        </Panel>

        <EntrancePanel controls />
      </div>

      <div className="grid-2">
        <Panel title={`Students inside (${insideIds.length})`} subtitle="Verified entries. Exit releases the seat and queue ticket.">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Student</th><th>Since</th><th>Via</th><th>Queue</th><th>Seat</th><th /></tr>
              </thead>
              <tbody>
                {insideIds.map((id) => {
                  const s = studentById(state, id)
                  const t = activeTicketOf(state, id)
                  const seat = seatOf(state, id)
                  return (
                    <tr key={id}>
                      <td>{s.name}<div className="small muted">{s.roll}</div></td>
                      <td>{fmtClock(state.inside[id].since)}</td>
                      <td>{state.inside[id].method}</td>
                      <td>{t ? `#${t.no}` : '–'}</td>
                      <td>{seat ? seat.id : '–'}</td>
                      <td><button className="btn btn-sm btn-ghost" onClick={() => act('SCAN_EXIT', { studentId: id, method: 'QR' })}>Exit</button></td>
                    </tr>
                  )
                })}
                {insideIds.length === 0 && <tr><td colSpan="6" className="muted">Nobody inside yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Recent scans">
          <ul className="scan-list">
            {state.scans.slice(0, 14).map((s) => (
              <li key={s.id} className={s.ok ? 'ok' : 'bad'}>
                <span>{fmtClockSec(s.t)}</span>
                <span>{studentById(state, s.studentId)?.name || s.studentId}</span>
                <span>{s.dir === 'in' ? 'IN' : 'OUT'} · {s.method}</span>
                <span>{s.ok ? '✔' : `✖ ${s.reason}`}</span>
              </li>
            ))}
          </ul>
          <SimTag>Scanner events are simulated</SimTag>
        </Panel>
      </div>
    </>
  )
}

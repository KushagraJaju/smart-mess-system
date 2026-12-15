import { useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { AlertList, SensorPanel } from '../../components/monitors.jsx'
import { Panel } from '../../components/ui.jsx'

export default function StaffAlerts() {
  const { state, act } = useStore()
  const [values, setValues] = useState({ waiting: '', queue: '', food: '', incoming: '', outgoing: '' })
  const [text, setText] = useState(state.announcement?.text || '')

  const fields = [
    { key: 'waiting', label: 'Waiting at entrance', current: state.entrance.waiting },
    { key: 'queue', label: 'Simulated people in queue', current: state.anon.queue },
    { key: 'food', label: 'Simulated people at counters', current: state.anon.food },
    { key: 'incoming', label: 'Total incoming today', current: state.entrance.incoming },
    { key: 'outgoing', label: 'Total outgoing today', current: state.entrance.outgoing },
  ]

  const apply = (e) => {
    e.preventDefault()
    act('CORRECT_COUNTS', { values })
    setValues({ waiting: '', queue: '', food: '', incoming: '', outgoing: '' })
  }

  return (
    <>
      <div className="grid-2">
        <AlertList />
        <SensorPanel />
      </div>
      <div className="grid-2">
        <Panel title="Manual count corrections" subtitle="Fix a counter when a sensor miscounts. Leave a box empty to keep its value.">
          <form onSubmit={apply} className="form-grid">
            {fields.map((f) => (
              <label key={f.key} className="field">
                <span>{f.label} <em className="muted">(now {f.current})</em></span>
                <input type="number" min="0" placeholder={String(f.current)} value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
              </label>
            ))}
            <button className="btn btn-red" type="submit">Apply corrections</button>
          </form>
          <p className="small muted">To check a student out by hand, use Gate & Verification → Students inside → Exit.</p>
        </Panel>

        <Panel title="Announcement to students" subtitle="Shown at the top of every student dashboard">
          <textarea rows="3" value={text} placeholder="e.g. Counter 2 is serving biryani today!" onChange={(e) => setText(e.target.value)} />
          <div className="btn-row">
            <button className="btn btn-yellow" onClick={() => act('ANNOUNCE', { text })}>📢 Publish</button>
            <button className="btn btn-ghost" onClick={() => { setText(''); act('ANNOUNCE', { text: '' }) }}>Clear</button>
          </div>
          {state.announcement && <div className="announcement">📢 {state.announcement.text}</div>}
        </Panel>
      </div>
    </>
  )
}

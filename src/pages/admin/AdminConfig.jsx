import { useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { MEAL_PERIODS, ZONES, mealRange } from '../../state/selectors.js'
import { CrowdSimControls, SensorPanel } from '../../components/monitors.jsx'
import { Panel } from '../../components/ui.jsx'
import Picker from '../../components/Picker.jsx'

// The form re-mounts whenever the saved config changes (after Save or Reset),
// so the inputs always start from the current values.
export default function AdminConfig() {
  const { state } = useStore()
  return <ConfigPage key={JSON.stringify(state.config)} />
}

function ConfigPage() {
  const { state, act } = useStore()
  const c = state.config
  const [form, setForm] = useState({
    dining: c.seatCount,
    messCapacity: c.messCapacity,
    entrance: c.zoneCapacity.entrance,
    queue: c.zoneCapacity.queue,
    food: c.zoneCapacity.food,
    serviceTimeMin: c.serviceTimeMin,
    verifySec: c.verifySec,
    diningLimitMin: c.diningLimitMin,
    extensionMin: c.extensionMin,
    mealOverride: c.mealOverride,
  })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const n = (v, min) => Math.max(min, Number(v) || min)

  const save = (e) => {
    e.preventDefault()
    act('CONFIG_UPDATE', {
      config: {
        messCapacity: n(form.messCapacity, 10),
        zoneCapacity: { entrance: n(form.entrance, 1), queue: n(form.queue, 1), food: n(form.food, 1), dining: n(form.dining, 4) },
        serviceTimeMin: n(form.serviceTimeMin, 0.1),
        verifySec: n(form.verifySec, 1),
        diningLimitMin: n(form.diningLimitMin, 1),
        extensionMin: n(form.extensionMin, 1),
        mealOverride: form.mealOverride,
      },
    })
  }

  // Two-click confirmation (no browser pop-ups needed).
  const [confirming, setConfirming] = useState(null)
  const reset = (mode) => {
    if (confirming !== mode) return setConfirming(mode)
    setConfirming(null)
    act('RESET', { mode })
  }

  const field = (key, label, props = {}) => (
    <label className="field">
      <span>{label}</span>
      <input type="number" value={form[key]} onChange={set(key)} {...props} />
    </label>
  )

  return (
    <>
      <div className="grid-2">
        <Panel title="Mess configuration" subtitle="Changes apply instantly to every dashboard">
          <form onSubmit={save} className="form-grid">
            <div className="zone-config">
              <div className="zone-config-title">Zone capacities (people)</div>
              {ZONES.map((z) => (
                <label key={z.id} className="zone-config-row">
                  <span className="zone-code">{z.code}</span>
                  <span className="zone-config-name">
                    {z.name}
                    <small>{z.id === 'dining' ? 'Seats, arranged in tables of 4 (4–120)' : z.purpose}</small>
                  </span>
                  <input
                    type="number"
                    min={z.id === 'dining' ? 4 : 1}
                    max={z.id === 'dining' ? 120 : 500}
                    value={form[z.id]}
                    onChange={set(z.id)}
                    aria-label={`${z.code} ${z.name} capacity`}
                  />
                </label>
              ))}
            </div>
            {field('messCapacity', 'Overall mess capacity (people)', { min: 10 })}
            {field('serviceTimeMin', 'Minutes to serve one student', { step: 0.5, min: 0.5 })}
            {field('verifySec', 'Seconds to verify one student', { min: 1 })}
            {field('diningLimitMin', 'Dining time limit (min)', { min: 1 })}
            {field('extensionMin', 'Extra time per request (min)', { min: 1 })}
            <div className="field">
              <span>Current meal period</span>
              <Picker
                ariaLabel="Current meal period"
                value={form.mealOverride}
                onChange={(v) => setForm((f) => ({ ...f, mealOverride: v }))}
                options={[
                  { value: 'auto', label: 'Automatic (from clock)' },
                  ...MEAL_PERIODS.map((p) => ({ value: p.id, label: `${p.name} (${mealRange(p)})` })),
                ]}
              />
            </div>
            <button type="submit" className="btn btn-red">💾 Save configuration</button>
          </form>
          <p className="small muted">Reducing seats releases the removed seats. Students on them lose their seat.</p>
        </Panel>

        <div className="stack">
          <Panel title="Demo data" subtitle="Stored in this browser with localStorage">
            <div className="btn-col">
              <button className="btn btn-yellow" onClick={() => reset('sample')}>
                {confirming === 'sample' ? '⚠ Click again to confirm reset' : '↺ Reset to sample lunch crowd'}
              </button>
              <button className="btn btn-dark" onClick={() => reset('empty')}>
                {confirming === 'empty' ? '⚠ Click again to clear everything' : '🧹 Start with an empty mess'}
              </button>
            </div>
            <p className="small muted">Reset also restores default settings. You stay signed in as admin.</p>
          </Panel>
          <CrowdSimControls />
        </div>
      </div>
      <SensorPanel />
    </>
  )
}

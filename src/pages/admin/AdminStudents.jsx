import { useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { activeTicketOf, seatOf } from '../../state/selectors.js'
import { fmtClock } from '../../utils/format.js'
import { ActivityLog } from '../../components/monitors.jsx'
import { Panel } from '../../components/ui.jsx'

export default function AdminStudents() {
  const { state } = useStore()
  const [search, setSearch] = useState('')
  const list = state.students.filter((s) => `${s.name} ${s.roll} ${s.hostel}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="grid-main-side">
      <Panel
        title={`Registered demo students (${state.students.length})`}
        actions={<input className="search" placeholder="Search name, roll, hostel" value={search} onChange={(e) => setSearch(e.target.value)} />}
      >
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Student</th><th>Hostel</th><th>Meal plan</th><th>Status</th><th>Queue</th><th>Seat</th></tr>
            </thead>
            <tbody>
              {list.map((s) => {
                const inside = state.inside[s.id]
                const t = activeTicketOf(state, s.id)
                const seat = seatOf(state, s.id)
                return (
                  <tr key={s.id}>
                    <td>{s.name}<div className="small muted">{s.roll} · {s.rfid}</div></td>
                    <td>{s.hostel}</td>
                    <td className={s.mealPlan === 'Active' ? 'text-green' : 'text-red'}>{s.mealPlan}</td>
                    <td>{inside ? <span className="text-green">Inside since {fmtClock(inside.since)}</span> : <span className="muted">Outside</span>}</td>
                    <td>{t ? `#${t.no} (${t.status})` : '–'}</td>
                    <td>{seat ? seat.id : '–'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      <ActivityLog limit={60} title="Full activity log" />
    </div>
  )
}

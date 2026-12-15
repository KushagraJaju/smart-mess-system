// ---------------------------------------------------------------
// Sidebar navigation and top bar, shared by all three roles.
// ---------------------------------------------------------------
import { useStore, useNow } from '../state/store.jsx'
import { getMealPeriod, studentById } from '../state/selectors.js'
import { fmtClockSec } from '../utils/format.js'
import Picker from './Picker.jsx'

const ROLE_LABEL = { student: 'Student', staff: 'Mess Staff', admin: 'Administrator' }

export function Sidebar({ items, page, setPage }) {
  const { state, act } = useStore()
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-logo">🍔</span>
        <div>
          <div className="brand-name">SmartMess</div>
          <div className="brand-sub">Access & Crowd Control</div>
        </div>
      </div>
      <div className="role-pill">{ROLE_LABEL[state.session.role]} view</div>
      <nav>
        {items.map((it) => (
          <button key={it.id} className={`nav-item ${page === it.id ? 'active' : ''}`} onClick={() => setPage(it.id)}>
            <span className="nav-icon">{it.icon}</span>
            <span>{it.label}</span>
          </button>
        ))}
      </nav>
      <button className="nav-item nav-logout" onClick={() => act('LOGOUT')}>
        <span className="nav-icon">⇄</span>
        <span>Switch role</span>
      </button>
      <div className="sidebar-foot">Frontend demo · simulated data</div>
    </aside>
  )
}

export function Topbar({ title }) {
  const { state, act } = useStore()
  const now = useNow(1000)
  const meal = getMealPeriod(now, state.config.mealOverride)
  const me = studentById(state, state.session.studentId)
  return (
    <header className="topbar">
      <div>
        <h1>{title}</h1>
        <div className="small muted">{new Date(now).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' })} · {fmtClockSec(now)}</div>
      </div>
      <div className="topbar-right">
        <span className={`meal-chip ${meal.open ? 'open' : 'closed'}`} title={meal.overridden ? 'Set by admin (demo override)' : 'Based on the current time'}>
          🍽 {meal.name} <small>{meal.range}</small>
        </span>
        {state.session.role === 'student' && (
          <div className="switcher" title="Demo only: view the app as a different student">
            <span className="small muted">Demo student</span>
            <Picker
              ariaLabel="Switch demo student"
              searchable
              value={me?.id}
              onChange={(id) => act('SWITCH_STUDENT', { studentId: id })}
              options={state.students.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.roll})`,
                hint: s.mealPlan !== 'Active' ? 'plan expired' : state.inside[s.id] ? 'inside' : '',
                tone: s.mealPlan !== 'Active' ? 'red' : 'green',
              }))}
            />
          </div>
        )}
      </div>
    </header>
  )
}

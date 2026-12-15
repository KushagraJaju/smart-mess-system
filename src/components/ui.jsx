// ---------------------------------------------------------------
// Small reusable UI pieces: panels, stat cards, badges, bars.
// ---------------------------------------------------------------
import { useEffect, useState } from 'react'
import { useStore } from '../state/store.jsx'

export function SimTag({ children = 'SIMULATED' }) {
  return <span className="sim-tag" title="This control or value is simulated for the demo">{children}</span>
}

export function Panel({ title, subtitle, actions, sim, children, className = '' }) {
  return (
    <section className={`panel ${sim ? 'panel-sim' : ''} ${className}`}>
      {(title || actions) && (
        <div className="panel-head">
          <div>
            {title && (
              <h3>
                {title} {sim && <SimTag />}
              </h3>
            )}
            {subtitle && <p className="muted small">{subtitle}</p>}
          </div>
          {actions && <div className="panel-actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

export function StatCard({ icon, label, value, sub, tone = 'dark', badge }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-top">
        <span className="stat-icon">{icon}</span>
        {badge}
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

export function CrowdBadge({ level }) {
  return <span className={`badge level-${level.key}`}>{level.label}</span>
}

export function CapacityBar({ pct, level }) {
  return (
    <div className="cap-bar" title={`${pct}%`}>
      <div className={`cap-fill level-bg-${level.key}`} style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  )
}

export function ZoneCard({ zone, controls }) {
  return (
    <div className={`zone-card border-${zone.level.key}`}>
      <div className="zone-head">
        <span className="zone-icon">{zone.icon}</span>
        <div className="zone-title">
          <span className="zone-code">{zone.code}</span> {zone.name}
          <div className="zone-purpose">{zone.purpose}</div>
        </div>
        <CrowdBadge level={zone.level} />
      </div>
      <div className="zone-numbers">
        <strong>{zone.count}</strong>
        <span className="muted"> / {zone.capacity}</span>
        <span className="zone-pct">{zone.pct}% full</span>
      </div>
      <CapacityBar pct={zone.pct} level={zone.level} />
      {zone.stale && <div className="stale-note">⚠ Camera offline – last known value</div>}
      {controls}
    </div>
  )
}

export function ZoneGrid({ zones, renderControls }) {
  return (
    <div className="zone-grid">
      {zones.map((z) => (
        <ZoneCard key={z.id} zone={z} controls={renderControls ? renderControls(z) : null} />
      ))}
    </div>
  )
}

// Zone hierarchy table: Z01-Z04 with capacity, live occupancy and status.
export function ZoneTable({ zones }) {
  return (
    <div className="table-wrap">
      <table className="table zone-table">
        <thead>
          <tr><th>Zone</th><th>Name</th><th>Primary purpose</th><th>Capacity</th><th>Live</th><th>%</th><th>Status</th></tr>
        </thead>
        <tbody>
          {zones.map((z) => (
            <tr key={z.id}>
              <td><span className="zone-code">{z.code}</span></td>
              <td>{z.icon} {z.name}</td>
              <td className="muted">{z.purpose}</td>
              <td>{z.capacity}</td>
              <td><strong>{z.count}</strong>{z.stale ? ' ⚠' : ''}</td>
              <td>{z.pct}%</td>
              <td><CrowdBadge level={z.level} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function EmptyState({ icon = '🍽️', title, children }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <div className="empty-title">{title}</div>
      {children && <div className="muted">{children}</div>}
    </div>
  )
}

// Shows the latest notice from the reducer for 3.5 seconds.
export function Toast() {
  const { state } = useStore()
  const [shown, setShown] = useState(null)
  useEffect(() => {
    if (state.notice) setShown(state.notice)
  }, [state.notice])
  useEffect(() => {
    if (!shown) return undefined
    const id = setTimeout(() => setShown(null), 3500)
    return () => clearTimeout(id)
  }, [shown])
  if (!shown) return null
  return (
    <div className={`toast toast-${shown.type}`} role="status" onClick={() => setShown(null)}>
      {shown.type === 'error' ? '✖ ' : shown.type === 'success' ? '✔ ' : 'ℹ '}
      {shown.text}
    </div>
  )
}

export function Announcement() {
  const { state } = useStore()
  if (!state.announcement) return null
  return (
    <div className="announcement">
      📢 <strong>Mess notice:</strong> {state.announcement.text}
    </div>
  )
}

// ---------------------------------------------------------------
// Feedback system: star display, summary charts and the staff/admin
// feedback board (filter, reply, acknowledge, resolve).
// ---------------------------------------------------------------
import { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUS, feedbackStats, studentById, zoneById } from '../state/selectors.js'
import { fmtClock } from '../utils/format.js'
import { BarChart } from './charts.jsx'
import Picker from './Picker.jsx'
import { EmptyState, Panel, StatCard } from './ui.jsx'

export function Stars({ value, size = 'sm' }) {
  return (
    <span className={`stars stars-${size}`} aria-label={`${value} out of 5 stars`} title={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= Math.round(value) ? 'on' : ''}>★</span>
      ))}
    </span>
  )
}

export function fmtWhen(t) {
  const d = new Date(t)
  const today = new Date()
  const sameDay = d.toDateString() === today.toDateString()
  return sameDay ? `Today ${fmtClock(t)}` : `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${fmtClock(t)}`
}

export function zoneLabel(id) {
  const z = zoneById(id)
  return z ? `${z.code} ${z.name}` : 'General'
}

// Summary cards + charts, used on the staff/admin feedback page and admin overview.
export function FeedbackSummary({ compact = false }) {
  const { state } = useStore()
  const s = feedbackStats(state.feedback)
  return (
    <>
      <div className="stat-grid">
        <StatCard icon="⭐" label="Average rating" value={s.count ? s.avg.toFixed(1) : '–'} sub={s.count ? <Stars value={s.avg} /> : 'no feedback yet'} tone="yellow" />
        <StatCard icon="💬" label="Total feedback" value={s.count} sub={`${s.distribution[0] + s.distribution[1]} low (1–2 ★)`} tone="dark" />
        <StatCard icon="🆕" label="New, not yet seen" value={s.newCount} sub="waiting for staff" tone={s.newCount ? 'red' : 'green'} />
        <StatCard icon="✅" label="Resolved" value={`${s.resolvedPct}%`} sub={`${s.resolved} of ${s.count}`} tone="green" />
      </div>
      {!compact && (
        <div className="grid-3">
          <Panel title="Rating distribution">
            <BarChart data={s.distribution.map((v, i) => ({ label: `${i + 1}★`, value: v }))} height={160} />
          </Panel>
          <Panel title="By category" subtitle="Count · average rating">
            <ul className="plain-list">
              {s.byCategory.map((c) => (
                <li key={c.cat}>
                  <span>{c.cat}</span>
                  <span className="small">{c.count} · {c.count ? <><Stars value={c.avg} /> {c.avg.toFixed(1)}</> : '–'}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="By zone" subtitle="Count · average rating">
            <ul className="plain-list">
              {s.byZone.map((z) => (
                <li key={z.id}>
                  <span>{z.id === 'general' ? 'General' : `${z.code} ${z.name}`}</span>
                  <span className="small">{z.count} · {z.count ? z.avg.toFixed(1) + ' ★' : '–'}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </>
  )
}

function FeedbackItem({ f }) {
  const { state, act } = useStore()
  const [reply, setReply] = useState(f.reply || '')
  const student = studentById(state, f.studentId)
  const who = f.anonymous ? 'Anonymous student' : `${student?.name || 'Student'} · ${student?.roll || ''}`
  return (
    <li className={`fb-item fb-${f.status} ${f.rating <= 2 ? 'fb-low' : ''}`}>
      <div className="fb-top">
        <Stars value={f.rating} />
        <span className={`fb-status st-${f.status}`}>{FEEDBACK_STATUS[f.status]}</span>
        <span className="small muted fb-when">#{f.id} · {fmtWhen(f.t)} · {f.meal}</span>
      </div>
      <div className="fb-tags">
        <span className="chip">{f.category}</span>
        <span className="chip">{zoneLabel(f.zone)}</span>
        <span className="small muted">{who}</span>
      </div>
      {f.comment ? <p className="fb-comment">“{f.comment}”</p> : <p className="fb-comment muted">No comment, rating only.</p>}
      <div className="fb-reply-row">
        <input
          value={reply}
          maxLength={300}
          placeholder="Reply to the student (optional)"
          onChange={(e) => setReply(e.target.value)}
          aria-label={`Reply to feedback ${f.id}`}
        />
        <div className="fb-actions">
          <button className="btn btn-sm btn-ghost" disabled={f.status !== 'new'} onClick={() => act('FEEDBACK_UPDATE', { id: f.id, status: 'acknowledged', reply })}>
            👀 Acknowledge
          </button>
          <button className="btn btn-sm btn-green" disabled={f.status === 'resolved' && reply === f.reply} onClick={() => act('FEEDBACK_UPDATE', { id: f.id, status: 'resolved', reply })}>
            ✔ {f.status === 'resolved' ? 'Update reply' : 'Resolve'}
          </button>
          {f.status === 'resolved' && (
            <button className="btn btn-sm btn-ghost" onClick={() => act('FEEDBACK_UPDATE', { id: f.id, status: 'acknowledged', reply })}>↩ Reopen</button>
          )}
        </div>
      </div>
    </li>
  )
}

// Full board for staff and admin.
export function FeedbackBoard() {
  const { state } = useStore()
  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('newest')

  let list = state.feedback.filter((f) => (status === 'all' || f.status === status) && (category === 'all' || f.category === category))
  if (sort === 'lowest') list = [...list].sort((a, b) => a.rating - b.rating || b.t - a.t)
  const counts = { all: state.feedback.length }
  Object.keys(FEEDBACK_STATUS).forEach((k) => (counts[k] = state.feedback.filter((f) => f.status === k).length))

  return (
    <>
      <FeedbackSummary />
      <Panel
        title={`Student feedback (${list.length})`}
        subtitle="Acknowledge new feedback, reply, and mark it resolved once fixed. Students see your reply."
      >
        <div className="fb-filters">
          <div className="segmented">
            {['all', ...Object.keys(FEEDBACK_STATUS)].map((k) => (
              <button key={k} className={status === k ? 'active' : ''} onClick={() => setStatus(k)}>
                {k === 'all' ? 'All' : FEEDBACK_STATUS[k]} <small>{counts[k]}</small>
              </button>
            ))}
          </div>
          <div className="fb-filter-pickers">
            <Picker
              ariaLabel="Filter by category"
              value={category}
              onChange={setCategory}
              options={[{ value: 'all', label: 'All categories' }, ...FEEDBACK_CATEGORIES.map((c) => ({ value: c, label: c }))]}
            />
            <Picker
              ariaLabel="Sort feedback"
              value={sort}
              onChange={setSort}
              options={[{ value: 'newest', label: 'Newest first' }, { value: 'lowest', label: 'Lowest rating first' }]}
            />
          </div>
        </div>
        {list.length === 0 ? (
          <EmptyState icon="💬" title="No feedback here">Nothing matches these filters.</EmptyState>
        ) : (
          <ul className="fb-list">
            {list.map((f) => <FeedbackItem key={`${f.id}-${f.updatedAt}`} f={f} />)}
          </ul>
        )}
      </Panel>
    </>
  )
}

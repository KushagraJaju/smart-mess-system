// Student feedback: rate the meal and a zone, and see staff replies.
import { useEffect, useRef, useState } from 'react'
import { useMe } from './useMe.js'
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUS, ZONES, getMealPeriod } from '../../state/selectors.js'
import { Stars, fmtWhen, zoneLabel } from '../../components/Feedback.jsx'
import Picker from '../../components/Picker.jsx'
import { EmptyState, Panel } from '../../components/ui.jsx'

const RATING_WORDS = ['', 'Very poor', 'Poor', 'Okay', 'Good', 'Excellent']

export default function StudentFeedback() {
  const { state, act, me } = useMe()
  const [rating, setRating] = useState(0)
  const [category, setCategory] = useState(FEEDBACK_CATEGORIES[0])
  const [zone, setZone] = useState('general')
  const [comment, setComment] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const meal = getMealPeriod(Date.now(), state.config.mealOverride)
  const mine = state.feedback.filter((f) => f.studentId === me.id)
  const needsComment = rating > 0 && rating <= 2 && comment.trim().length < 5

  // Clear the form only once the feedback has actually been accepted.
  const sentFrom = useRef(null)
  const latestId = mine[0]?.id ?? 0
  useEffect(() => {
    if (sentFrom.current !== null && latestId !== sentFrom.current) {
      sentFrom.current = null
      setRating(0)
      setComment('')
      setAnonymous(false)
    }
  }, [latestId])

  const submit = (e) => {
    e.preventDefault()
    sentFrom.current = latestId
    act('FEEDBACK_SUBMIT', { studentId: me.id, rating, category, zone, comment, anonymous })
  }

  return (
    <div className="grid-main-side">
      <Panel title="Give feedback" subtitle={`About ${meal.open ? meal.name.toLowerCase() : 'your last meal'} · goes straight to the mess team`}>
        <form onSubmit={submit} className="fb-form">
          <div className="field">
            <span>Your rating</span>
            <div className="star-input" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={rating === i}
                  aria-label={`${i} star${i > 1 ? 's' : ''}`}
                  className={i <= rating ? 'on' : ''}
                  onClick={() => setRating(i)}
                >
                  ★
                </button>
              ))}
              <span className="star-word">{rating ? RATING_WORDS[rating] : 'Tap a star'}</span>
            </div>
          </div>

          <div className="field">
            <span>What is it about?</span>
            <div className="chip-choices">
              {FEEDBACK_CATEGORIES.map((c) => (
                <button key={c} type="button" className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span>Which zone?</span>
            <Picker
              ariaLabel="Zone"
              value={zone}
              onChange={setZone}
              options={[{ value: 'general', label: 'General / whole mess' }, ...ZONES.map((z) => ({ value: z.id, label: `${z.code} ${z.name}`, hint: z.purpose }))]}
            />
          </div>

          <label className="field">
            <span>Comment {rating > 0 && rating <= 2 ? '(required for 1–2 stars)' : '(optional)'}</span>
            <textarea rows={3} maxLength={300} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What went well, or what should we fix?" />
            <em className="small muted">{comment.length}/300</em>
          </label>

          <label className="check-row">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
            <span>Send anonymously (staff will not see your name)</span>
          </label>

          <button type="submit" className="btn btn-red btn-block" disabled={!rating || needsComment}>
            📨 Send feedback
          </button>
          {!rating && <p className="small muted">Choose a star rating to send.</p>}
          {needsComment && <p className="small text-red">Please write a few words about what went wrong.</p>}
        </form>
      </Panel>

      <Panel title={`My feedback (${mine.length})`} subtitle="Staff replies appear here">
        {mine.length === 0 ? (
          <EmptyState icon="💬" title="No feedback yet">Your sent feedback and staff replies will show here.</EmptyState>
        ) : (
          <ul className="fb-list">
            {mine.map((f) => (
              <li key={f.id} className={`fb-item fb-${f.status}`}>
                <div className="fb-top">
                  <Stars value={f.rating} />
                  <span className={`fb-status st-${f.status}`}>{FEEDBACK_STATUS[f.status]}</span>
                  <span className="small muted fb-when">{fmtWhen(f.t)}</span>
                </div>
                <div className="fb-tags">
                  <span className="chip">{f.category}</span>
                  <span className="chip">{zoneLabel(f.zone)}</span>
                  {f.anonymous && <span className="small muted">sent anonymously</span>}
                </div>
                {f.comment && <p className="fb-comment">“{f.comment}”</p>}
                {f.reply && <div className="fb-staff-reply">💬 Mess team: {f.reply}</div>}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}

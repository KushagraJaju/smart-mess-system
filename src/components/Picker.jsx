// ---------------------------------------------------------------
// Picker: a drop-down list drawn by the app itself.
// Used instead of the browser's native <select>, because the native
// pop-up list does not open inside some embedded previews and
// phone web views. This one works the same everywhere.
// ---------------------------------------------------------------
import { useEffect, useId, useRef, useState } from 'react'

/**
 * options: [{ value, label, hint?, tone? }]  tone: 'red' | 'green' | 'muted'
 */
export default function Picker({ value, onChange, options, searchable = false, ariaLabel, placeholder = 'Select…' }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)
  const listRef = useRef(null)
  const listId = useId()

  const current = options.find((o) => o.value === value)
  const q = query.trim().toLowerCase()
  const shown = q ? options.filter((o) => `${o.label} ${o.hint || ''}`.toLowerCase().includes(q)) : options

  // Close when clicking or tapping anywhere outside the picker.
  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  // Scroll the chosen option into view when the list opens.
  useEffect(() => {
    if (!open || !listRef.current) return
    const el = listRef.current.querySelector('[aria-selected="true"]')
    if (el) el.scrollIntoView({ block: 'nearest' })
  }, [open])

  const choose = (v) => {
    onChange(v)
    setOpen(false)
    setQuery('')
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false)
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const list = shown.length ? shown : options
      const i = list.findIndex((o) => o.value === value)
      const next = e.key === 'ArrowDown' ? Math.min(list.length - 1, i + 1) : Math.max(0, i - 1)
      if (list[next]) onChange(list[next].value)
      setOpen(true)
    }
    if (e.key === 'Enter' && open && q && shown.length) {
      e.preventDefault()
      choose(shown[0].value)
    }
  }

  return (
    <div className={`picker ${open ? 'open' : ''}`} ref={rootRef} onKeyDown={onKeyDown}>
      <button
        type="button"
        className="picker-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="picker-label">
          {current ? current.label : placeholder}
          {current?.hint && <small className={`picker-hint ptone-${current.tone || 'muted'}`}>{current.hint}</small>}
        </span>
        <span className="picker-caret" aria-hidden="true">▾</span>
      </button>

      {open && (
        <div className="picker-pop">
          {searchable && (
            <input
              className="picker-search"
              placeholder="Type to search…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          <ul className="picker-list" role="listbox" id={listId} ref={listRef}>
            {shown.map((o) => (
              <li key={o.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={o.value === value}
                  className={o.value === value ? 'selected' : ''}
                  onClick={() => choose(o.value)}
                >
                  <span>{o.label}</span>
                  {o.hint && <small className={`ptone-${o.tone || 'muted'}`}>{o.hint}</small>}
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="picker-empty">No match</li>}
          </ul>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------
// Hand-made charts (plain SVG / CSS, no chart library).
// ---------------------------------------------------------------

// Vertical bar chart. data = [{ label, value }]
export function BarChart({ data, highlight, height = 160, unit = '' }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="bar-chart" style={{ height }}>
      {data.map((d) => (
        <div className="bar-col" key={d.label} title={`${d.label}: ${d.value}${unit}`}>
          <span className="bar-val">{d.value || ''}</span>
          <div className={`bar ${d.label === highlight ? 'bar-hl' : ''}`} style={{ height: `${(d.value / max) * 100}%` }} />
          <span className="bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

// Simple line chart. series = [{ name, color, values: [numbers] }]
export function LineChart({ series, height = 160 }) {
  const width = 400
  const pad = 24
  const all = series.flatMap((s) => s.values)
  const max = Math.max(5, ...all)
  const len = Math.max(2, ...series.map((s) => s.values.length))
  const x = (i) => pad + (i / (len - 1)) * (width - pad * 2)
  const y = (v) => height - pad - (v / max) * (height - pad * 2)
  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="line-chart" role="img" aria-label="Trend chart">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad} x2={width - pad} y1={y(max * f)} y2={y(max * f)} className="grid-line" />
            <text x={2} y={y(max * f) + 4} className="axis-text">
              {Math.round(max * f)}
            </text>
          </g>
        ))}
        {series.map((s) => (
          <polyline
            key={s.name}
            fill="none"
            stroke={s.color}
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
          />
        ))}
      </svg>
      <div className="legend">
        {series.map((s) => (
          <span key={s.name}>
            <i style={{ background: s.color }} /> {s.name}
          </span>
        ))}
      </div>
    </div>
  )
}

// Donut chart. parts = [{ label, value, color }]
export function Donut({ parts, center, size = 150 }) {
  const total = Math.max(1, parts.reduce((a, p) => a + p.value, 0))
  const r = 52
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 140 140" width={size} height={size} role="img" aria-label="Donut chart">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#eee" strokeWidth="18" />
        {parts.map((p) => {
          const len = (p.value / total) * c
          const el = (
            <circle
              key={p.label}
              cx="70"
              cy="70"
              r={r}
              fill="none"
              stroke={p.color}
              strokeWidth="18"
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
            />
          )
          offset += len
          return el
        })}
        <text x="70" y="68" textAnchor="middle" className="donut-big">
          {center?.value}
        </text>
        <text x="70" y="88" textAnchor="middle" className="donut-small">
          {center?.label}
        </text>
      </svg>
      <div className="legend legend-col">
        {parts.map((p) => (
          <span key={p.label}>
            <i style={{ background: p.color }} /> {p.label}: <strong>{p.value}</strong>
          </span>
        ))}
      </div>
    </div>
  )
}

// Circular progress ring used by the dining timer.
export function Ring({ fraction, color, children, size = 200 }) {
  const r = 80
  const c = 2 * Math.PI * r
  const f = Math.max(0, Math.min(1, fraction))
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" width={size} height={size}>
        <circle cx="100" cy="100" r={r} fill="none" stroke="#eee" strokeWidth="16" />
        <circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={`${f * c} ${c}`}
          transform="rotate(-90 100 100)"
        />
      </svg>
      <div className="ring-inner">{children}</div>
    </div>
  )
}

// A QR-code-LOOKING pattern drawn from the student's code (not a real, scannable QR).
export function QrPattern({ text, size = 150 }) {
  const n = 21
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const bits = []
  for (let i = 0; i < n * n; i++) {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    bits.push((h >>> 0) % 2 === 0)
  }
  const finder = (r, c) => {
    const inBox = (r0, c0) => r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7
    const box = inBox(0, 0) ? [0, 0] : inBox(0, n - 7) ? [0, n - 7] : inBox(n - 7, 0) ? [n - 7, 0] : null
    if (!box) return null
    const rr = r - box[0]
    const cc = c - box[1]
    return rr === 0 || rr === 6 || cc === 0 || cc === 6 || (rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4)
  }
  const cells = []
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const f = finder(r, c)
      if (f === true || (f === null && bits[r * n + c])) cells.push(<rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" />)
    }
  }
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} className="qr" role="img" aria-label="Demo QR code">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
      <g fill="#252525">{cells}</g>
    </svg>
  )
}

'use client'

import { useState } from 'react'

const RANGES = [
  ['day', 'Days'],
  ['week', 'Weeks'],
  ['month', 'Months'],
]

const W = 720
const H = 220

function rangeLabel(range) {
  if (range === 'day') return 'last 30 days'
  if (range === 'week') return 'last 12 weeks'
  return 'last 12 months'
}

/* Catmull-Rom to cubic bezier, so the line eases like a Corbel chart */
function smoothPath(points) {
  if (!points.length) return ''
  if (points.length === 1) return 'M' + points[0].x + ',' + points[0].y
  let d = 'M' + points[0].x + ',' + points[0].y
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] || p2
    const t = 0.16
    const c1x = p1.x + (p2.x - p0.x) * t
    const c1y = p1.y + (p2.y - p0.y) * t
    const c2x = p2.x - (p3.x - p1.x) * t
    const c2y = p2.y - (p3.y - p1.y) * t
    d += ' C' + c1x + ',' + c1y + ' ' + c2x + ',' + c2y + ' ' + p2.x + ',' + p2.y
  }
  return d
}

export default function ReviewTrend({
  series,
  peak,
  total,
  range,
  onRangeChange,
  product,
  onProductChange,
  products = [],
  reduced,
  delay = 0,
}) {
  const [hover, setHover] = useState(null)

  const n = series.length
  const max = Math.max(peak, 1)
  const points = series.map((b, i) => ({
    x: n > 1 ? (i / (n - 1)) * W : W / 2,
    y: H - (b.count / max) * H,
  }))
  const line = smoothPath(points)
  const area = n ? line + ' L' + points[n - 1].x + ',' + H + ' L' + points[0].x + ',' + H + ' Z' : ''

  const active = hover !== null && hover < n ? series[hover] : null
  const activePoint = hover !== null && hover < n ? points[hover] : null
  const activePct = hover !== null && n > 1 ? (hover / (n - 1)) * 100 : 0
  const edge = activePct < 12 ? 'start' : activePct > 88 ? 'end' : 'mid'

  return (
    <section className="ds-card ds-chart ds-rise" style={{ animationDelay: delay + 's' }}>
      <div className="ds-card-head">
        <div>
          <h2 className="ds-card-title">Reviews over time</h2>
          <p className="ds-card-sub">
            {total === 0
              ? 'No reviews in this period yet'
              : total + ' review' + (total === 1 ? '' : 's') + ' in the ' + rangeLabel(range)}
          </p>
        </div>
        <div className="ds-controls">
          <div className="ds-select-wrap">
            <select
              className="ds-select"
              value={product}
              onChange={(e) => onProductChange(e.target.value)}
              aria-label="Filter by product"
            >
              <option value="all">All products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="ds-seg ds-seg-sm">
            {RANGES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={'ds-seg-btn' + (range === value ? ' is-on' : '')}
                onClick={() => onRangeChange(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ds-plot" onMouseLeave={() => setHover(null)}>
        <svg
          className="ds-plot-svg"
          viewBox={'0 0 ' + W + ' ' + H}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="dsAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: 'var(--chart-fill)' }} stopOpacity="0.26" />
              <stop offset="70%" style={{ stopColor: 'var(--chart-fill)' }} stopOpacity="0.05" />
              <stop offset="100%" style={{ stopColor: 'var(--chart-fill)' }} stopOpacity="0" />
            </linearGradient>
            <linearGradient id="dsLineStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" style={{ stopColor: 'var(--chart-1)' }} />
              <stop offset="55%" style={{ stopColor: 'var(--chart-2)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--chart-3)' }} />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <line
              key={f}
              x1="0"
              x2={W}
              y1={H * f}
              y2={H * f}
              style={{ stroke: 'var(--grid-dash)' }}
              strokeWidth="1"
              strokeDasharray="3 6"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {n > 0 && <path d={area} fill="url(#dsAreaFill)" className="ds-area" />}
          {n > 0 && (
            <path
              d={line}
              fill="none"
              stroke="url(#dsLineStroke)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              pathLength="1"
              className="ds-line"
            />
          )}
        </svg>

        {activePoint && (
          <>
            <span className="ds-plot-guide" style={{ left: activePct + '%' }} />
            <span
              className="ds-plot-dot"
              style={{ left: activePct + '%', top: (1 - active.count / max) * 100 + '%' }}
            />
            <div className={'ds-tip is-' + edge} style={{ left: activePct + '%' }}>
              <span className="ds-tip-label">{active.full}</span>
              <span className="ds-tip-value">
                {active.count} review{active.count === 1 ? '' : 's'}
              </span>
            </div>
          </>
        )}

        <div className="ds-plot-hits">
          {series.map((b, i) => (
            <button
              type="button"
              key={i}
              className="ds-hit"
              tabIndex={-1}
              aria-label={b.full + ': ' + b.count + ' review' + (b.count === 1 ? '' : 's')}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
            />
          ))}
        </div>
      </div>

      <div className="ds-axis" aria-hidden="true">
        {series.map((b, i) => {
          const hide = series.length >= 20 ? i % 5 !== 0 : series.length > 8 && i % 2 !== 0
          return (
            <span key={i} className="ds-axis-label">
              {hide ? '' : b.label}
            </span>
          )
        })}
      </div>

      <div className="ds-chart-foot">
        <span className="ds-legend">
          <i className="ds-legend-dot" /> Reviews collected
        </span>
        <span className="ds-chart-peak">Peak {'\u00b7'} {peak} per {range === 'month' ? 'month' : range === 'week' ? 'week' : 'day'}</span>
      </div>
    </section>
  )
}

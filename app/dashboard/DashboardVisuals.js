'use client'

/* ------------------------------------------------------------------ */
/* Sparkline - tiny trend line for KPI tiles                           */
/* ------------------------------------------------------------------ */
export function Sparkline({ values = [], color = 'var(--chart-1)', width = 54, height = 22 }) {
  if (!values.length) return <svg className="ds-spark" width={width} height={height} aria-hidden="true" />

  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const span = max - min || 1
  const step = values.length > 1 ? width / (values.length - 1) : width
  const pts = values.map((v, i) => ({
    x: i * step,
    y: height - 2 - ((v - min) / span) * (height - 4),
  }))

  let d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    const t = 0.18
    d +=
      ' C' +
      (p1.x + (p2.x - p0.x) * t).toFixed(1) + ',' + (p1.y + (p2.y - p0.y) * t).toFixed(1) + ' ' +
      (p2.x - (p3.x - p1.x) * t).toFixed(1) + ',' + (p2.y - (p3.y - p1.y) * t).toFixed(1) + ' ' +
      p2.x.toFixed(1) + ',' + p2.y.toFixed(1)
  }

  const area =
    d + ' L' + width + ',' + height + ' L0,' + height + ' Z'
  // The id ends up inside url(#...), so it must stay a plain identifier even
  // when the colour is a CSS variable such as var(--chart-fill).
  const id = 'spk' + (color.replace(/[^a-z0-9]/gi, '') || 'c') + values.join('').replace(/[^a-z0-9]/gi, '').slice(0, 8)

  return (
    <svg className="ds-spark" width={width} height={height} viewBox={'0 0 ' + width + ' ' + height} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: color }} stopOpacity="0.16" />
          <stop offset="100%" style={{ stopColor: color }} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={'url(#' + id + ')'} />
      <path d={d} fill="none" style={{ stroke: color }} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Gauge - approval rate arc                                           */
/* ------------------------------------------------------------------ */
export function Gauge({ value = 0, segments = [] }) {
  const size = 200
  const cx = size / 2
  const cy = size / 2 + 4
  const r = 78
  const stroke = 13

  const polar = (deg) => {
    const rad = ((180 - deg) * Math.PI) / 180
    return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) }
  }

  const arc = (from, to) => {
    const a = polar(from)
    const b = polar(to)
    const large = Math.abs(to - from) > 180 ? 1 : 0
    return 'M' + a.x + ',' + a.y + ' A' + r + ',' + r + ' 0 ' + large + ' 1 ' + b.x + ',' + b.y
  }

  const pct = Math.max(0, Math.min(100, value))
  const total = segments.reduce((n, s) => n + s.value, 0) || 1

  const arcs = segments.reduce((acc, s) => {
    const prev = acc.length ? acc[acc.length - 1].to : 0
    const span = (s.value / total) * 180
    const to = Math.min(180, prev + span)
    acc.push({ ...s, from: prev, to })
    return acc
  }, [])

  return (
    <div className="ds-gauge-wrap">
      <svg className="ds-gauge-svg" viewBox={'0 0 ' + size + ' ' + (size / 2 + 10)} aria-hidden="true">
        <path
          d={arc(0, 180)}
          fill="none"
          style={{ stroke: 'var(--track)' }}
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        {arcs.map((s, i) => {
          if (s.to - s.from < 0.4) return null
          return (
            <path
              key={i}
              d={arc(s.from + 1.5, s.to - 1.5)}
              fill="none"
              stroke={s.color}
              strokeWidth={stroke}
              strokeLinecap="round"
            />
          )
        })}
      </svg>
      <div className="ds-gauge-val">
        <b>{pct}%</b>
        <span>approved for the web</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Donut - rating distribution                                         */
/* ------------------------------------------------------------------ */
export function RatingDonut({ buckets = [], total = 0, average = '0.0' }) {
  const size = 108
  const stroke = 12
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const sum = buckets.reduce((n, b) => n + b.count, 0)

  const arcs = buckets.reduce((acc, b) => {
    const prev = acc.length ? acc[acc.length - 1].offset + acc[acc.length - 1].len : 0
    const len = sum ? (b.count / sum) * c : 0
    acc.push({ ...b, len, offset: prev })
    return acc
  }, [])

  return (
    <div className="ds-donut-wrap">
      <svg className="ds-donut-svg" width={size} height={size} viewBox={'0 0 ' + size + ' ' + size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: 'var(--track)' }} strokeWidth={stroke} />
        {arcs.map((a, i) =>
          a.count ? (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={a.color}
              strokeWidth={stroke}
              strokeDasharray={a.len + ' ' + (c - a.len)}
              strokeDashoffset={-a.offset}
              strokeLinecap="butt"
            />
          ) : null
        )}
      </svg>
      <div className="ds-donut-mid">
        <b>{average}</b>
        <span>{total} review{total === 1 ? '' : 's'}</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Heatmap - 12 weeks of daily activity                                */
/* ------------------------------------------------------------------ */
export function ActivityHeatmap({ cells = [], lead = 0 }) {
  const level = (n) => {
    if (!n) return ''
    if (n === 1) return 'l1'
    if (n === 2) return 'l2'
    if (n <= 4) return 'l3'
    return 'l4'
  }

  const sum = cells.reduce((n, c) => n + c.count, 0)

  return (
    <>
      <div className="ds-heat-grid">
        {Array.from({ length: lead }).map((_, i) => (
          <span key={'lead' + i} aria-hidden="true" />
        ))}
        {cells.map((cell, i) => (
          <span
            key={i}
            className={'ds-heat-cell ' + level(cell.count)}
            title={
              cell.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
              ' - ' +
              cell.count +
              ' review' +
              (cell.count === 1 ? '' : 's')
            }
          />
        ))}
      </div>
      <div className="ds-heat-foot">
        <span className="ds-heat-legend">
          Quiet
          <i style={{ background: 'var(--track)' }} />
          <i className="ds-heat-cell l1" style={{ width: 8, height: 8 }} />
          <i className="ds-heat-cell l2" style={{ width: 8, height: 8 }} />
          <i className="ds-heat-cell l3" style={{ width: 8, height: 8 }} />
          <i className="ds-heat-cell l4" style={{ width: 8, height: 8 }} />
          Busy
        </span>
        <span className="ds-heat-sum">
          <b>{sum}</b> in 12 weeks
        </span>
      </div>
    </>
  )
}

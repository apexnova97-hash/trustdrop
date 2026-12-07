'use client'

import { useState } from 'react'
import Link from 'next/link'
import ShinyButton from './ShinyButton'

const STARS = [1, 2, 3, 4, 5]
const LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent']

const CSS = `
  .rf { width:100%; display:flex; flex-direction:column; align-items:center; color:#2B1160;
        font-family:Inter, system-ui, -apple-system, sans-serif; text-align:left; }
  .rf *, .rf *::before, .rf *::after { box-sizing:border-box; }
  .rf-stars { display:flex; align-items:center; justify-content:center; gap:2px; margin:3px 0 0; }
  .rf-star { background:none; border:0; padding:0 2px; cursor:pointer; line-height:1;
             font-size:calc(var(--spl-u, 5px) * 4.6); color:#D8CDF4;
             transition:transform .22s cubic-bezier(.16,1,.3,1), color .18s; }
  .rf-star:hover, .rf-star:focus-visible { transform:translateY(-2px) scale(1.1); }
  .rf-star.on { color:#7C3AED; }
  .rf-star:focus-visible { outline:2px solid #3B1B86; outline-offset:2px; border-radius:6px; }
  .rf-star-label { margin-left:8px; font-size:max(10px, calc(var(--spl-u, 5px) * 2.4));
                   font-weight:700; color:#4C3A85; min-width:3.5em; }
  .rf-grid { display:grid; grid-template-columns:1fr 1fr; gap:5px; width:100%; margin-top:2px; }
  .rf-field { width:100%; background:rgba(255,255,255,.82); border:1px solid #DCD3F5; border-radius:9px;
              padding:7px 10px; font-family:inherit; font-size:max(11px, calc(var(--spl-u, 5px) * 2.4));
              color:#2B1160; outline:none; transition:border-color .18s, box-shadow .22s; }
  .rf-field::placeholder { color:#A79BC9; }
  .rf-field:focus { border-color:#7C3AED; box-shadow:0 0 0 3px rgba(124,58,237,.16); background:#fff; }
  .rf-area { grid-column:1 / -1; resize:none; line-height:1.5;
             height:calc(var(--spl-u, 5px) * 9.5); }
  .rf-hint { width:100%; display:flex; justify-content:space-between; gap:8px; margin-top:0;
             font-size:max(8.5px, calc(var(--spl-u, 5px) * 2)); color:#8B7DB5; }
  .rf-hint .err { color:#BE123C; font-weight:600; }
  .rf-actions { width:100%; margin-top:4px; display:flex; align-items:center; gap:8px; }
  .rf-actions > :last-child { margin-left:auto; }
  .rf-note { margin:0; font-size:max(8.5px, calc(var(--spl-u, 5px) * 2)); color:#8B7DB5; }
  .rf-note b { color:#3B1B86; }
  .rf-done { display:flex; flex-direction:column; align-items:center; gap:6px; margin-top:4px; }
  .rf-done-stars { display:flex; gap:3px; font-size:calc(var(--spl-u, 5px) * 4); color:#7C3AED; letter-spacing:1px; }
  .rf-done p { margin:0; font-size:max(10px, calc(var(--spl-u, 5px) * 2.3)); color:#6C5C99; text-align:center; max-width:26em; line-height:1.5; }
  .rf-link { display:inline-block; margin-top:4px; font-size:max(10px, calc(var(--spl-u, 5px) * 2.3));
             color:#3B1B86; font-weight:700; text-decoration:none; border-bottom:1px solid rgba(59,27,134,.35); }
  .rf-link:hover { border-color:#3B1B86; }
  /* Short screens: tighten spacing so the whole form stays on the paper. */
  @container (max-height:660px) {
    .rf-stars { margin-top:0; }
    .rf-field { padding:5px 9px; }
    .rf-area { height:calc(var(--spl-u, 5px) * 7.4); }
    .rf-actions { margin-top:2px; }
  }
`

export default function ReviewForm({
  name, setName,
  email, setEmail,
  rating, setRating,
  review, setReview,
  onSubmit,
  loading,
  submitted,
  businessName,
  active,
  compact = false,
}) {
  const [hovered, setHovered] = useState(0)

  const canSubmit = name.trim() && review.trim() && rating > 0 && !loading
  const shown = hovered || rating

  return (
    <div className="rf">
      <style>{CSS}</style>

      {submitted ? (
        <div className="rf-done">
          <div className="rf-done-stars" aria-label={rating + ' out of 5'}>
            {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
          </div>
          <p>
            {businessName ? businessName + ' will ' : 'The team will '}
            take a look before it goes live. Thanks{name ? ', ' + name.split(' ')[0] : ''} — that helps.
          </p>
          <Link className="rf-link" href="/">Back to TrustDrop</Link>
        </div>
      ) : (
        <>
          <div className="rf-stars" role="radiogroup" aria-label="Your rating">
            {STARS.map((s) => {
              const on = s <= shown
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={rating === s}
                  className={'rf-star' + (on ? ' on' : '')}
                  onMouseEnter={() => setHovered(s)}
                  onMouseLeave={() => setHovered(0)}
                  onFocus={() => setHovered(s)}
                  onBlur={() => setHovered(0)}
                  onClick={() => setRating(s)}
                  aria-label={s + ' star' + (s === 1 ? '' : 's')}
                >
                  ★
                </button>
              )
            })}
            <span className="rf-star-label">{shown ? LABELS[shown] : 'Rate us'}</span>
          </div>

          <div className="rf-grid">
            <label className="rf-sr" htmlFor="rf-name" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Your name</label>
            <input
              id="rf-name"
              className="rf-field"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name *"
              autoComplete="name"
            />
            <label className="rf-sr" htmlFor="rf-email" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Email (optional)</label>
            <input
              id="rf-email"
              className="rf-field"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (optional)"
              autoComplete="email"
            />
            <label className="rf-sr" htmlFor="rf-review" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Your review</label>
            <textarea
              id="rf-review"
              className="rf-field rf-area"
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="What did you think? Be honest — it helps."
              rows={compact ? 2 : 3}
              maxLength={600}
            />
          </div>

          <div className="rf-hint">
            <span className="err" role="status" aria-live="polite">
              {rating === 0 ? 'Pick a rating to continue' : ''}
            </span>
            <span>{review.length}/600</span>
          </div>

          <div className="rf-actions">
            <p className="rf-note">Powered by <b>TrustDrop</b></p>
            <ShinyButton
              onClick={onSubmit}
              disabled={!canSubmit}
              style={{
                // Scales with the card so a 320px-wide phone still gets a
                // one-line label instead of a two-line button.
                padding: 'clamp(.5rem, 2.4cqw, .7rem) clamp(.85rem, 4cqw, 1.35rem)',
                fontSize: 'clamp(.76rem, 3.1cqw, .9rem)',
                whiteSpace: 'nowrap',
              }}
            >
              {loading ? 'Sending…' : 'Send review'}
            </ShinyButton>
          </div>
        </>
      )}
    </div>
  )
}

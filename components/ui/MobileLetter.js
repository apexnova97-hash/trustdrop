'use client'

import * as React from 'react'

/**
 * MobileLetter — the same welcome moment as the desktop letter, sized for a
 * phone. A sealed envelope waits on the wall; pressing the wax breaks it, the
 * flap folds back, the envelope drops away and the paper letter rises out with
 * the review form printed on it.
 *
 * Pure CSS transforms (no WebGL), so it also covers browsers where the 3D card
 * on desktop would not run.
 */

const SITE = '/sealed/'

const INK = '#2B1160'
const GOLD = '#7C3AED'
const MUTED = '#6C5C99'

// Deterministic torn edge so the paper never shifts between renders.
function tornPolygon(seed, steps = 14, amp = 0.55) {
  let s = seed
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const pts = []
  const edge = (x0, y0, x1, y1, horizontal) => {
    for (let i = 1; i < steps; i++) {
      const f = i / steps
      const j = (rnd() - 0.5) * 2 * amp
      const x = x0 + (x1 - x0) * f + (horizontal ? 0 : j)
      const y = y0 + (y1 - y0) * f + (horizontal ? j : 0)
      pts.push(x.toFixed(2) + '% ' + y.toFixed(2) + '%')
    }
  }
  edge(0, 0, 100, 0, true)
  edge(100, 0, 100, 100, false)
  edge(100, 100, 0, 100, true)
  edge(0, 100, 0, 0, false)
  return 'polygon(' + pts.join(',') + ')'
}

const CSS =
  '.ml-root{position:relative;width:100%;min-height:100svh;display:grid;place-items:center;padding:20px 18px;overflow:hidden;container-type:inline-size;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:' + INK + ';background:radial-gradient(120% 90% at 40% 30%,#F7F4FF 0%,#EDE7FD 48%,#D9CEF6 100%)}' +
  '.ml-root *{box-sizing:border-box}' +
  '.ml-bloom{position:absolute;border-radius:50%;filter:blur(60px);pointer-events:none}' +
  '.ml-bloom.a{width:70%;aspect-ratio:1;left:-18%;top:-10%;background:#BFDBFF;opacity:.6}' +
  '.ml-bloom.b{width:62%;aspect-ratio:1;right:-16%;bottom:-8%;background:#C9B4FF;opacity:.55}' +
  '.ml-stage{position:relative;width:100%;max-width:440px;display:grid;place-items:center;z-index:1}' +
  '.ml-env{position:absolute;top:50%;left:50%;width:min(84vw,420px);aspect-ratio:1.08/0.7;transform:translate(-50%,-50%);transform-style:preserve-3d;transition:transform .55s cubic-bezier(.16,1,.3,1),opacity .45s ease}' +
  '.ml-env[data-stage="closed"]{opacity:1}' +
  '.ml-env[data-stage="opening"]{transform:translate(-50%,-38%) scale(.96);opacity:1}' +
  '.ml-env[data-stage="open"]{transform:translate(-50%,-16%) scale(.86);opacity:0;pointer-events:none}' +
  '.ml-face{position:absolute;inset:0;overflow:hidden}' +
  '.ml-back{background:linear-gradient(160deg,#F3EDFF,#DED3FA 62%,#C8B8F0)}' +
  '.ml-back-glow{position:absolute;inset:0;background:radial-gradient(80% 65% at 40% 25%,rgba(255,255,255,.85),transparent 72%)}' +
  '.ml-back img,.ml-pocket img{width:100%;height:100%;display:block;object-fit:cover;pointer-events:none;-webkit-user-drag:none}' +
  '.ml-back .ml-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(43,17,96,.02),rgba(43,17,96,.18))}' +
  '.ml-pocket{clip-path:polygon(0 0,50% 52%,100% 0,100% 100%,0 100%)}' +
  '.ml-pocket img{filter:hue-rotate(215deg) saturate(.85) brightness(1.18)}' +
  '.ml-pocket .ml-shade{position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(43,17,96,.16)),radial-gradient(80% 60% at 30% 25%,rgba(255,255,255,.4),transparent 70%)}' +
  '.ml-flap{height:64%;clip-path:polygon(0 0,100% 0,50% 96%);transform-origin:50% 0;transition:transform .62s cubic-bezier(.5,.05,.35,1);transform-style:preserve-3d;will-change:transform}' +
  '.ml-flap-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;clip-path:polygon(0 0,100% 0,50% 96%);overflow:hidden}' +
  '.ml-flap-face.inner{transform:rotateX(180deg);background:linear-gradient(165deg,#F3EDFF,#E1D7FB 55%,#CDBFF2)}' +
  '.ml-flap-face.inner .ml-liner-glow{position:absolute;inset:0;background:radial-gradient(70% 60% at 45% 25%,rgba(255,255,255,.7),transparent 70%)}' +
  '.ml-flap-face.outer .ml-foil{position:absolute;inset:0;background:linear-gradient(135deg,#CFE4FF,#4C8DFF 45%,#E6F0FF 70%,#6FA8FF)}' +
  '.ml-flap-face.outer .ml-foil-wrap{position:absolute;inset:2px;overflow:hidden;clip-path:polygon(0 0,100% 0,50% 96%)}' +
  '.ml-foil-wrap img{object-position:50% 0;filter:hue-rotate(215deg) saturate(.85) brightness(1.2)}' +
  '.ml-foil-wrap .ml-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.38),rgba(43,17,96,.1))}' +
  '.ml-env[data-stage="opening"] .ml-flap,.ml-env[data-stage="open"] .ml-flap{transform:rotateX(-176deg)}' +
  '.ml-seal{position:absolute;left:50%;top:56%;width:21%;aspect-ratio:1;translate:-50% -50%;border:0;padding:0;background:transparent;cursor:pointer;transition:transform .5s cubic-bezier(.16,1,.3,1),opacity .4s ease}' +
  '.ml-seal img{width:100%;height:100%;display:block;filter:hue-rotate(215deg) saturate(1.25) brightness(1.02) drop-shadow(0 6px 10px rgba(43,17,96,.35))}' +
  '.ml-seal::after{content:"";position:absolute;inset:-16%;border-radius:50%;border:1px solid rgba(59,27,134,.55);animation:ml-ping 2.6s cubic-bezier(.2,.7,.3,1) 1s infinite}' +
  '.ml-env[data-stage="opening"] .ml-seal,.ml-env[data-stage="open"] .ml-seal{opacity:0;transform:translate(-50%,-50%) scale(.72);pointer-events:none}' +
  '.ml-seal:focus-visible{outline:2px solid #3B1B86;outline-offset:6px;border-radius:50%}' +
  '@keyframes ml-ping{0%{opacity:.8;transform:scale(.84)}70%{opacity:0;transform:scale(1.18)}100%{opacity:0;transform:scale(1.18)}}' +
  '.ml-sheet{position:relative;width:100%;background:linear-gradient(168deg,#FFFDF8,#FAF7FF 62%,#F3EEFF);padding:26px 22px 20px;opacity:0;transform:translateY(14px) scale(.96);transition:opacity .5s ease,transform .6s cubic-bezier(.16,1,.3,1);pointer-events:none;--spl-u:5.6px;box-shadow:0 26px 50px -26px rgba(43,17,96,.5)}' +
  '.ml-sheet[data-stage="open"]{opacity:1;transform:none;pointer-events:auto;transition-delay:.22s}' +
  '.ml-sheet-in{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center}' +
  '.ml-seal-mark{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:#fff;box-shadow:0 10px 22px -12px rgba(43,17,96,.6);margin-bottom:12px}' +
  '.ml-seal-mark img{width:46px;height:46px;filter:hue-rotate(215deg) saturate(1.2)}' +
  '.ml-eyebrow{margin:0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:' + GOLD + ';font-weight:600}' +
  '.ml-head{margin:7px 0 0;font-family:"Plus Jakarta Sans",Inter,sans-serif;font-weight:800;font-size:25px;line-height:1.12;letter-spacing:-.03em;color:' + INK + ';text-wrap:balance}' +
  '.ml-body{margin:7px 0 0;font-size:13px;line-height:1.45;color:' + MUTED + ';max-width:30em}' +
  '.ml-content{width:100%;margin-top:14px;display:flex;flex-direction:column;align-items:center;gap:6px}' +
  '.ml-close{position:absolute;top:-6px;right:-4px;width:34px;height:34px;border:0;border-radius:50%;background:rgba(43,17,96,.06);color:' + MUTED + ';display:grid;place-items:center;cursor:pointer}' +
  '.ml-close:hover{background:rgba(43,17,96,.12);color:' + INK + '}' +
  '.ml-hint{position:absolute;left:0;right:0;bottom:26px;text-align:center;font-family:ui-monospace,Menlo,monospace;font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:rgba(43,17,96,.55);transition:opacity .4s ease;pointer-events:none}' +
  '.ml-hint[data-on="0"]{opacity:0}' +
  '@media (max-height:700px){.ml-head{font-size:22px}.ml-body{font-size:12.5px}.ml-sheet{padding:20px 18px 16px}.ml-seal-mark{width:44px;height:44px;margin-bottom:8px}.ml-seal-mark img{width:38px;height:38px}}' +
  '@media (prefers-reduced-motion:reduce){.ml-env,.ml-flap,.ml-seal,.ml-sheet,.ml-hint{transition:none}.ml-seal::after{animation:none}}'

export default function MobileLetter({
  name = 'TrustDrop',
  issue = 'Review request',
  eyebrow = 'A note for you',
  headline = 'How did we do?',
  body = 'A couple of honest lines is all it takes. Your note goes to the team before it appears anywhere public.',
  doneEyebrow = 'Sealed and sent',
  doneHeadline = 'Thank you — your note is on its way.',
  children,
  done,
  doneContent,
  onClose,
}) {
  const [stage, setStage] = React.useState('closed')
  const torn = React.useMemo(() => tornPolygon(11), [])

  const open = () => {
    if (stage !== 'closed') return
    setStage('opening')
    // Let the flap finish opening before the letter rises.
    setTimeout(() => setStage('open'), 520)
  }
  const close = () => {
    setStage('closed')
    onClose && onClose()
  }

  React.useEffect(() => {
    if (stage !== 'open') return
    const onKey = (e) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])

  return (
    <div className="ml-root">
      <style>{CSS}</style>
      <div className="ml-bloom a" aria-hidden="true" />
      <div className="ml-bloom b" aria-hidden="true" />

      <div className="ml-stage">
        <div className="ml-env" data-stage={stage} aria-hidden={stage !== 'closed'}>
          <div className="ml-face ml-back" aria-hidden="true">
            <div className="ml-back-glow" />
            <div className="ml-shade" />
          </div>
          <div className="ml-face ml-pocket" aria-hidden="true">
            <img src={SITE + 'kraft.webp'} alt="" draggable={false} />
            <div className="ml-shade" />
          </div>
          <div className="ml-face ml-flap" aria-hidden="true">
            <div className="ml-flap-face outer">
              <div className="ml-foil" />
              <div className="ml-foil-wrap">
                <img src={SITE + 'kraft.webp'} alt="" draggable={false} />
                <div className="ml-shade" />
              </div>
            </div>
            <div className="ml-flap-face inner">
              <div className="ml-liner-glow" />
            </div>
          </div>
          <button
            type="button"
            className="ml-seal"
            aria-label="Break the seal and open the letter"
            tabIndex={stage === 'closed' ? 0 : -1}
            onClick={open}
          >
            <img src={SITE + 'seal.webp'} alt="" draggable={false} />
          </button>
        </div>

        <div
          className="ml-sheet"
          data-stage={stage}
          inert={stage !== 'open'}
          style={{ clipPath: torn }}
        >
          <div className="ml-sheet-in">
            {stage === 'open' && (
              <button type="button" className="ml-close" aria-label="Close the letter" onClick={close}>
                <svg width="12" height="12" viewBox="0 0 10 10" aria-hidden="true">
                  <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </button>
            )}
            <span className="ml-seal-mark" aria-hidden="true">
              <img src={SITE + 'seal.webp'} alt="" draggable={false} />
            </span>
            <p className="ml-eyebrow">· {done ? doneEyebrow : eyebrow} ·</p>
            <h2 className="ml-head">{done ? doneHeadline : headline}</h2>
            {!done && <p className="ml-body">{body}</p>}
            <div className="ml-content">{done ? doneContent : children}</div>
          </div>
        </div>
      </div>

      <p className="ml-hint" data-on={stage === 'closed' ? '1' : '0'} aria-live="polite">
        Press the seal to open
      </p>
    </div>
  )
}

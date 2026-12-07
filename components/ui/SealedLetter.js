'use client'

import * as React from 'react'
import MobileLetter from './MobileLetter'

/**
 * SealedLetter — adapted from the 21st.dev "SealedPopupLetter" component.
 *
 * The original was a TypeScript newsletter popup with pasted-in kraft paper
 * art. This port:
 *  - runs on the project's JavaScript setup (no TS toolchain needed),
 *  - serves the cut-outs from /public/sealed so the page owns its assets,
 *  - re-skins the whole scene in the TrustDrop palette (light blue, white,
 *    deep purple) instead of brown paper + wax,
 *  - takes the form as children, because the review form is real and writes to
 *    Supabase (the original only hashed an email address),
 *  - falls back to a flat, readable card when WebGL is unavailable, so nobody
 *    can end up on a page they cannot use.
 */

const SITE = '/sealed/'

export const ART = {
  sheet: { src: 'sheet.webp', w: 1200, h: 758 },
  kraft: 'kraft.webp',
  liner: 'liner.webp',
  seal: { src: 'seal.webp', w: 514, h: 514 },
  stars: [
    { src: 'star-0.webp', w: 120, h: 116 },
    { src: 'star-1.webp', w: 120, h: 119 },
    { src: 'star-2.webp', w: 120, h: 119 },
    { src: 'star-3.webp', w: 120, h: 120 },
    { src: 'star-4.webp', w: 120, h: 121 },
  ],
  layers: [
    { src: 'layer-hills.webp', w: 1400, h: 458, s: 0.03, x: 0.0, wf: 0.96, lift: 0.05 },
    { src: 'layer-houses.webp', w: 1400, h: 537, s: 0.13, x: 0.0, wf: 0.95, lift: 0 },
    { src: 'layer-quay.webp', w: 1500, h: 482, s: 0.22, x: 0.0, wf: 0.95, lift: 0 },
  ],
}

const STARS = [
  [0.1, 0.12, 0.045, 0, 0.0], [0.22, 0.3, 0.03, 1, 1.1], [0.36, 0.09, 0.035, 2, 0.4],
  [0.5, 0.2, 0.05, 3, 1.8], [0.6, 0.06, 0.03, 4, 0.7], [0.68, 0.27, 0.04, 1, 2.3],
  [0.8, 0.1, 0.036, 0, 1.4], [0.88, 0.3, 0.028, 2, 0.2], [0.3, 0.17, 0.026, 3, 2.0],
  [0.44, 0.33, 0.024, 4, 0.9], [0.14, 0.4, 0.024, 3, 1.6],
]

/* TrustDrop palette: light blue, white, deep purple. */
const WALL_HI = '#F4F1FF'
const WALL_LO = '#D6CBF6'
const INK = '#2B1160'
const MUTED = '#6C5C99'
const PAPER = '#FBFAFF'
const BRAND = '#3B1B86'
const SKY = '#4C8DFF'
const GOLD = '#7C3AED'
const ERROR = '#BE123C'

export const END = 4.3
export const FOLD_OPEN = 54

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const inOut = (x) => {
  x = clamp01(x)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
const out3 = (x) => 1 - Math.pow(1 - clamp01(x), 3)
const spring = (x) => {
  x = clamp01(x)
  const c = 1.25
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2)
}

function pose(t) {
  return {
    crack: out3(t / 0.3),
    flap: inOut((t - 0.15) / 0.6),
    slide: inOut((t - 0.95) / 1.05),
    exit: inOut((t - 1.95) / 0.8),
    tip: inOut((t - 2.4) / 0.65),
    open: inOut((t - 2.9) / 0.62),
    pop: [0, 1, 2].map((i) => Math.min(spring((t - 3.05 - i * 0.09) / 0.6), inOut((t - 2.9) / 0.62))),
    stars: out3((t - 3.4) / 0.6),
    copy: out3((t - 3.5) / 0.55),
    chrome: out3((t - 3.75) / 0.5),
  }
}

const fold = (open) => 180 - (180 - FOLD_OPEN) * open
const lidTurn = (phi) => FOLD_OPEN - phi
const layerTilt = (phi, k) => -(1 - k) * (180 - phi)
const cardWidth = (cw, ch) => {
  const narrow = cw / ch < 0.72
  return Math.max(200, Math.min(ch * 0.7, cw * (narrow ? 0.82 : 0.9), 640))
}
// Phone-shaped frames get a taller card so the form has room without shrinking
// the type to unreadable sizes. Desktop keeps the wide postcard proportion.
const cardHeight = (W, cw, ch) => (cw / ch < 0.72 ? W * 0.98 : W * 0.64)

function tornEdge(x0, y0, x1, y1, n, amp, seed) {
  const pts = []
  let s = seed
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  for (let i = 1; i < n; i++) {
    const f = i / n
    const j = (rnd() - 0.5) * 2 * amp
    pts.push((x0 + dx * f + nx * j).toFixed(1) + 'px ' + (y0 + dy * f + ny * j).toFixed(1) + 'px')
  }
  return pts
}

const CSS =
  '.spl-root{position:relative;width:100%;overflow:hidden;container-type:size;isolation:isolate;color:var(--spl-ink);font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}' +
  '.spl-root *{box-sizing:border-box}' +
  '.spl-root img{max-width:none;display:block;pointer-events:none;-webkit-user-drag:none}' +
  '.spl-wall{position:absolute;inset:0;background:radial-gradient(120% 95% at 42% 36%,var(--spl-wall-hi) 0%,#E4DCFB 46%,var(--spl-wall-lo) 100%)}' +
  '.spl-bloom{position:absolute;border-radius:50%;filter:blur(70px);pointer-events:none}' +
  '.spl-bloom.a{width:46%;aspect-ratio:1;left:-8%;top:-14%;background:#BFDBFF;opacity:.55}' +
  '.spl-bloom.b{width:40%;aspect-ratio:1;right:-6%;bottom:-16%;background:#C9B4FF;opacity:.5}' +
  '.spl-grain{position:absolute;inset:0;width:100%;height:100%;opacity:.1;mix-blend-mode:multiply;pointer-events:none}' +
  '.spl-stage{position:absolute;inset:0;touch-action:pan-y;cursor:grab}' +
  '.spl-stage[data-drag="1"]{cursor:grabbing}' +
  '.spl-world,.spl-g{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}' +
  '.spl-world{left:50%;top:50%;pointer-events:none}' +
  '.spl-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}' +
  '.spl-g[data-live="1"] button,.spl-g[data-live="1"] input,.spl-g[data-live="1"] textarea,.spl-g[data-live="1"] select,.spl-g[data-live="1"] a,.spl-g[data-live="1"] form,.spl-world .spl-seal-btn{pointer-events:auto}' +
  '.spl-fill{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
  '.spl-shade{position:absolute;inset:0;pointer-events:none}' +
  '.spl-shadow{position:absolute;background:rgba(43,17,96,.38);filter:blur(var(--spl-blur));border-radius:6px}' +
  '.spl-seal-btn{position:absolute;border:0;padding:0;margin:0;background:transparent;border-radius:50%;cursor:pointer;outline:none}' +
  '.spl-seal-btn::after{content:"";position:absolute;inset:-16%;border-radius:50%;border:1px solid rgba(59,27,134,.65);opacity:0;animation:spl-ping 2.6s cubic-bezier(.2,.7,.3,1) 1.2s infinite}' +
  '.spl-seal-btn:focus-visible{box-shadow:0 0 0 2px var(--spl-paper),0 0 0 4px var(--spl-brand)}' +
  '.spl-seal-btn:hover::after{animation-duration:1.6s}' +
  '@keyframes spl-ping{0%{opacity:.85;transform:scale(.82)}70%{opacity:0;transform:scale(1.2)}100%{opacity:0;transform:scale(1.2)}}' +
  '.spl-star{position:absolute;animation:spl-twinkle 3.2s ease-in-out infinite;filter:saturate(0) brightness(1.15) sepia(.35) hue-rotate(215deg)}' +
  '@keyframes spl-twinkle{0%,100%{filter:saturate(0) brightness(1.15) sepia(.35) hue-rotate(215deg)}50%{filter:saturate(.2) brightness(1.45) sepia(.4) hue-rotate(215deg)}}' +
  '.spl-close{position:absolute;display:grid;place-items:center;border:0;background:transparent;color:var(--spl-muted);cursor:pointer;border-radius:50%;padding:0}' +
  '.spl-close:hover{color:var(--spl-ink);background:rgba(43,17,96,.07)}' +
  '.spl-close:focus-visible{outline:2px solid var(--spl-brand);outline-offset:1px}' +
  '.spl-copy{position:absolute;left:7%;right:7%;display:grid;text-align:center}' +
  '.spl-panel{grid-area:1/1;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;transition:opacity .38s ease,transform .5s cubic-bezier(.2,.7,.2,1)}' +
  '.spl-panel[data-on="0"]{opacity:0;transform:translateY(6px);pointer-events:none;transition-delay:0s}' +
  '.spl-panel[data-on="1"]{opacity:1;transform:none;transition-delay:.45s}' +
  '.spl-eyebrow{margin:0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:max(8.5px,calc(var(--spl-u)*2.05));letter-spacing:.3em;text-transform:uppercase;color:var(--spl-gold);font-weight:600}' +
  '.spl-head{margin:calc(var(--spl-u)*0.7) 0 0;font-family:"Plus Jakarta Sans",Inter,system-ui,sans-serif;font-weight:800;font-size:calc(var(--spl-u)*4.6);line-height:1.1;letter-spacing:-.025em;color:var(--spl-ink);text-wrap:balance}' +
  '.spl-body{margin:calc(var(--spl-u)*0.8) 0 0;max-width:32em;font-size:max(9.5px,calc(var(--spl-u)*2.3));line-height:1.4;color:var(--spl-muted)}' +
  '.spl-cover{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:calc(var(--spl-u)*1.2)}' +
  '.spl-mono{font-family:"Plus Jakarta Sans",Inter,sans-serif;font-weight:800;font-size:calc(var(--spl-u)*9);line-height:1;color:var(--spl-gold)}' +
  '.spl-name{font-family:"Plus Jakarta Sans",Inter,sans-serif;font-weight:800;font-size:calc(var(--spl-u)*4.6);color:var(--spl-ink);letter-spacing:-.03em;max-width:80%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
  '.spl-issue{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:max(8px,calc(var(--spl-u)*1.85));letter-spacing:.3em;text-transform:uppercase;color:var(--spl-muted)}' +
  '.spl-chrome{position:absolute;inset:0;display:grid;grid-template-columns:1fr auto 1fr;grid-template-rows:auto 1fr auto;align-items:center;column-gap:12px;padding:var(--spl-g);pointer-events:none;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:rgba(43,17,96,.62)}' +
  '.spl-label{grid-row:3;grid-column:1/-1;justify-self:start;white-space:nowrap;overflow:hidden;max-width:100%;transition:opacity .5s ease}' +
  '.spl-hint{grid-row:1;grid-column:2;justify-self:center;max-width:100%;text-align:center;text-wrap:balance;transition:opacity .5s ease}' +
  '.spl-pill{grid-row:1;grid-column:3;justify-self:end;pointer-events:auto;white-space:nowrap;font:inherit;letter-spacing:inherit;text-transform:inherit;color:inherit;background:rgba(255,255,255,.55);border:1px solid rgba(43,17,96,.22);border-radius:999px;padding:7px 14px;cursor:pointer;transition:background .25s ease,color .25s ease,opacity .5s ease}' +
  '.spl-pill:hover{background:#fff;color:var(--spl-ink)}' +
  '.spl-pill:focus-visible{outline:2px solid var(--spl-brand);outline-offset:2px}' +
  '@container (max-width:560px){.spl-hint{grid-row:2;grid-column:1/-1;align-self:start;margin-top:10px}.spl-label{display:none}}' +
  // Short frames (small phones in landscape, 320x568-class screens) need a
  // tighter stack or the form runs off the bottom of the paper.
  '@container (max-height:660px){.spl-head{font-size:calc(var(--spl-u)*4.1);margin-top:calc(var(--spl-u)*0.45)}.spl-body{font-size:max(9px,calc(var(--spl-u)*2.1));line-height:1.32;margin-top:calc(var(--spl-u)*0.5)}.spl-eyebrow{font-size:max(8px,calc(var(--spl-u)*1.9))}}' +
  '.spl-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}' +
  '@media (prefers-reduced-motion:reduce){.spl-seal-btn::after,.spl-star{animation:none}.spl-panel,.spl-hint,.spl-pill,.spl-label{transition:none}}'

export default function SealedLetter({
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
  height = 'min(100svh, 900px)',
  className = '',
}) {
  // The 3D scene runs everywhere it can, phones included — the card simply
  // takes a taller proportion on narrow frames. Only frames too small to hold a
  // form, or browsers without WebGL, fall back to the flat mobile letter.
  const can3d = React.useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia('(min-width: 320px) and (min-height: 480px)')
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => {
      if (!window.matchMedia('(min-width: 320px) and (min-height: 480px)').matches) return false
      try {
        const c = document.createElement('canvas')
        return !!(c.getContext('webgl2') || c.getContext('webgl'))
      } catch {
        return false
      }
    },
    () => false
  )

  if (!can3d) {
    return (
      <MobileLetter
        name={name}
        issue={issue}
        eyebrow={eyebrow}
        headline={headline}
        body={body}
        doneEyebrow={doneEyebrow}
        doneHeadline={doneHeadline}
        done={done}
        doneContent={doneContent}
      >
        {children}
      </MobileLetter>
    )
  }

  return <LetterScene {...{ name, issue, eyebrow, headline, body, doneEyebrow, doneHeadline, children, done, doneContent, height, className }} />
}

function LetterScene({
  name, issue, eyebrow, headline, body, doneEyebrow, doneHeadline, children, done, doneContent, height, className,
}) {
  const uid = React.useId().replace(/:/g, '')
  const rootRef = React.useRef(null)
  const stageRef = React.useRef(null)
  const worldRef = React.useRef(null)
  const envRef = React.useRef(null)
  const flapRef = React.useRef(null)
  const sealLoRef = React.useRef(null)
  const cardRef = React.useRef(null)
  const shadowRef = React.useRef(null)
  const shadowCardRef = React.useRef(null)
  const shadowLidRef = React.useRef(null)
  const lidRef = React.useRef(null)
  const copyRef = React.useRef(null)
  const chromeRef = React.useRef(null)
  const layerRefs = React.useRef([])

  const [size, setSize] = React.useState({ cw: 0, ch: 0 })
  const [opened, setOpened] = React.useState(false)
  const [closer, setCloser] = React.useState(false)

  const live = React.useRef({
    t: 0,
    dir: 0,
    yaw: 0,
    pitch: 0,
    yawT: 0,
    pitchT: 0,
    hx: 0,
    hy: 0,
    view: 0,
    viewT: 0,
    drag: null,
    reduced: false,
    visible: true,
    size: { cw: 0, ch: 0 },
    clock: 0,
  })

  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      const s = { cw: Math.round(r.width), ch: Math.round(r.height) }
      live.current.size = s
      setSize((p) => (p.cw === s.cw && p.ch === s.ch ? p : s))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMq = () => (live.current.reduced = mq.matches)
    onMq()
    mq.addEventListener('change', onMq)
    const pin = (e) => {
      const t = e.target
      if (t.scrollTop || t.scrollLeft) {
        t.scrollTop = 0
        t.scrollLeft = 0
      }
    }
    el.addEventListener('scroll', pin, true)
    const io = new IntersectionObserver((es) => (live.current.visible = es[0]?.isIntersecting ?? true))
    io.observe(el)
    return () => {
      ro.disconnect()
      io.disconnect()
      el.removeEventListener('scroll', pin, true)
      mq.removeEventListener('change', onMq)
    }
  }, [])

  const W = cardWidth(size.cw || 1200, size.ch || 760)
  const h = cardHeight(W, size.cw || 1200, size.ch || 760)
  const narrow = (size.cw || 1200) / (size.ch || 760) < 0.72
  const EW = W * 1.08
  const EH = W * 0.7

  React.useEffect(() => {
    let raf = 0
    let last = performance.now()
    const L = live.current

    const draw = () => {
      const { cw, ch } = L.size
      if (!cw || !ch) return
      const W = cardWidth(cw, ch)
      const h = cardHeight(W, cw, ch)
      const EH = W * 0.7
      const narrow = cw / ch < 0.72
      const p = pose(L.t)
      const phi = fold(p.open)
      const rad = (FOLD_OPEN * Math.PI) / 180
      const sway = L.reduced ? 0 : 1
      const idle = Math.sin(L.clock * 1.1) * sway
      const oy = -Math.min(26, ch * 0.035)

      const P = W * 4.4
      const mag = Math.max(1, Math.min(1.16, (cw - 40) / (W * 1.16), (ch * 0.86) / (W * 1.12)))
      const zoomZ = P * (1 - 1 / mag)
      const v = L.view
      const yaw = L.yaw - v * (cw < W * 1.7 ? 0 : 14)
      const pitch = L.pitch - 4 + v * 9 + idle * 0.8 * (1 - p.exit)

      const world = worldRef.current
      if (world) {
        world.style.transform =
          'translate3d(0,' + (oy + v * h * 0.12).toFixed(2) + 'px,' + (v * zoomZ).toFixed(2) +
          'px) rotateX(' + pitch.toFixed(3) + 'deg) rotateY(' + yaw.toFixed(3) + 'deg)'
      }

      const envY0 = h * 0.12 + idle * 3 * (1 - p.flap)
      const envY = envY0 + p.slide * W * 0.3 + p.exit * (ch * 0.5 + W * 0.9)
      const envFade = 1 - clamp01((p.exit - 0.45) / 0.5)
      const env = envRef.current
      if (env) {
        env.style.transform = 'translate3d(0,' + envY.toFixed(2) + 'px,0)'
        env.style.setProperty('--spl-env-o', envFade.toFixed(3))
      }
      const flap = flapRef.current
      if (flap) {
        flap.style.transform =
          'translate3d(0,' + (-EH / 2).toFixed(2) + 'px,' + (4 - 6 * p.flap).toFixed(2) +
          'px) rotateX(' + (178 * p.flap).toFixed(2) + 'deg)'
        // Once the flap has folded back it lies behind the envelope's back
        // panel, so it should not be visible at all. Without this, its inner
        // face keeps depth-sorting in front of the rising card and slices
        // through the cover text. Driving it off the flap's own angle keeps it
        // hidden only while it is folded up, so closing brings it back as it
        // comes down instead of ghosting above the envelope.
        flap.style.opacity = (1 - clamp01((p.flap - 0.6) / 0.3)).toFixed(3)
      }
      const sealLo = sealLoRef.current
      if (sealLo) {
        sealLo.style.transform =
          'translate3d(0,' + (p.crack * W * 0.012).toFixed(2) + 'px,4.6px) rotate(' + (p.crack * 5).toFixed(2) + 'deg)'
      }

      const cardPre = envY0 + p.slide * W * 0.3 - EH / 2 + W * 0.04 - p.slide * h * 0.97
      const mid = -h * 0.5
      const settled = h * 0.5 - h * Math.cos(rad) * 0.5 + h * 0.02
      const cardY = cardPre + (mid - cardPre) * p.exit + (settled - mid) * (0.55 * p.tip + 0.45 * p.open)
      const cardZ = p.exit * W * 0.05
      const tilt = -FOLD_OPEN * (1 - p.tip)
      // A phone card is taller than the envelope it comes out of. While still
      // packed it shrinks to fit the pocket, then grows to full size as it
      // slides free — otherwise the folded sheet would hang below the envelope
      // on narrow screens.
      const packed = narrow ? Math.min(1, (EH * 0.92) / Math.max(1, h)) : 1
      const grow = packed + (1 - packed) * inOut((p.slide - 0.1) / 0.8)
      const card = cardRef.current
      const cardT =
        'translate3d(0,' + cardY.toFixed(2) + 'px,' + cardZ.toFixed(2) + 'px) rotateX(' + tilt.toFixed(3) + 'deg)' +
        (grow < 0.999 ? ' scale3d(' + grow.toFixed(3) + ',' + grow.toFixed(3) + ',1)' : '')
      if (card) {
        card.style.transform = cardT
        // A phone card is taller than the envelope, so its folded sheet would
        // hang below the pocket while the flap opens. Keep it out of sight until
        // it has risen far enough to clear the envelope — the same moment the
        // sheet first appears from behind the pocket on desktop.
        const reveal = L.reduced ? (p.slide > 0.1 ? 1 : 0) : clamp01((p.slide - 0.12) / 0.5)
        card.style.opacity = reveal.toFixed(3)
      }
      const lidT = 'rotateX(' + lidTurn(phi).toFixed(3) + 'deg) translateZ(-1.5px)'
      const lid = lidRef.current
      if (lid) lid.style.transform = lidT

      ART.layers.forEach((ly, i) => {
        const el = layerRefs.current[i]
        if (!el) return
        const kk = p.pop[i]
        // The town is scaled down on a phone card so it stays in the upper half
        // instead of pressing on the form.
        const s = ly.s * h * (narrow ? 1.32 : 1)
        const py = s * Math.cos(rad) - (narrow ? h * 0.13 : 0)
        const pz = 0.6 + i * 0.3 + s * Math.sin(rad)
        el.style.transform =
          'translate3d(0,' + py.toFixed(2) + 'px,' + pz.toFixed(2) + 'px) rotateX(' +
          layerTilt(FOLD_OPEN, kk).toFixed(3) + 'deg) translateY(' + (-ly.lift * h * (narrow ? 0.8 : 1)).toFixed(2) + 'px)'
        el.style.opacity = clamp01(kk / 0.08).toFixed(3)
      })

      const sh = shadowRef.current
      if (sh) {
        sh.style.transform =
          'translate3d(' + (W * 0.06).toFixed(2) + 'px,' + (W * 0.1).toFixed(2) + 'px,' + (-W * 0.2).toFixed(2) +
          'px) scale3d(1,1,0.02)'
        sh.style.opacity = (0.8 * (1 - v * 0.75) * Math.max(p.exit, 0.55 * p.slide)).toFixed(3)
      }
      const sc = shadowCardRef.current
      if (sc) sc.style.transform = cardT
      const sl = shadowLidRef.current
      if (sl) sl.style.transform = lidT

      const cp = copyRef.current
      if (cp) {
        cp.style.opacity = p.copy.toFixed(3)
        cp.style.transform = 'translateY(' + ((1 - p.copy) * 8).toFixed(2) + 'px)'
      }
      const cr = chromeRef.current
      if (cr) cr.style.setProperty('--spl-chrome', p.chrome.toFixed(3))
      const root = rootRef.current
      if (root) {
        root.style.setProperty('--spl-crease', (0.3 * p.open).toFixed(3))
        root.style.setProperty('--spl-stars', p.stars.toFixed(3))
      }
    }

    const tick = () => {
      raf = requestAnimationFrame(tick)
      const now = performance.now()
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!L.visible) return
      L.clock += dt
      if (L.dir !== 0) {
        if (L.reduced) L.t = L.dir > 0 ? END : 0
        else L.t += dt * (L.dir > 0 ? 1 : -1.35)
        if (L.t >= END) {
          L.t = END
          L.dir = 0
        } else if (L.t <= 0) {
          L.t = 0
          L.dir = 0
        }
      }
      const k = (rate) => 1 - Math.exp(-rate * dt)
      if (!L.drag && !L.reduced) {
        L.yaw += (L.yawT + L.hx * 5 - L.yaw) * k(5)
        L.pitch += (L.pitchT - L.hy * 4 - L.pitch) * k(5)
      } else {
        L.yaw += (L.yawT - L.yaw) * k(L.reduced ? 60 : 10)
        L.pitch += (L.pitchT - L.pitch) * k(L.reduced ? 60 : 10)
      }
      L.view += (L.viewT - L.view) * k(L.reduced ? 60 : 3.2)
      draw()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const play = React.useCallback((dir) => {
    live.current.dir = dir
    setOpened(dir > 0)
    if (dir < 0) {
      setCloser(false)
      live.current.viewT = 0
      live.current.yawT = 0
      live.current.pitchT = 0
    }
  }, [])

  React.useEffect(() => {
    if (!opened) return
    const onKey = (e) => {
      if (e.key === 'Escape') play(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [opened, play])

  const interactive = (t) => !!(t && t.closest && t.closest('input,button,a,textarea,select,label'))

  const onPointerDown = (e) => {
    if (interactive(e.target) || e.button !== 0) return
    live.current.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
    stageRef.current?.setAttribute('data-drag', '1')
    stageRef.current?.setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e) => {
    const L = live.current
    const r = rootRef.current?.getBoundingClientRect()
    if (r && e.pointerType === 'mouse') {
      L.hx = ((e.clientX - r.left) / r.width - 0.5) * 2
      L.hy = ((e.clientY - r.top) / r.height - 0.5) * 2
    }
    if (!L.drag || L.drag.id !== e.pointerId) return
    const dx = e.clientX - L.drag.x
    const dy = e.clientY - L.drag.y
    L.drag.x = e.clientX
    L.drag.y = e.clientY
    // A phone card fills most of the screen, so a generous tilt would push the
    // form's edges out of view. Keep the same gesture, smaller range.
    const yawMax = narrow ? 9 : 32
    const pitchMax = narrow ? 6 : 18
    L.yawT = Math.max(-yawMax, Math.min(yawMax, L.yawT + dx * 0.28))
    L.pitchT = Math.max(-pitchMax, Math.min(pitchMax, L.pitchT - dy * 0.2))
  }
  const onPointerUp = (e) => {
    const L = live.current
    if (L.drag && L.drag.id === e.pointerId) {
      L.drag = null
      stageRef.current?.removeAttribute('data-drag')
    }
  }
  const onPointerLeave = () => {
    live.current.hx = 0
    live.current.hy = 0
  }
  const onDoubleClick = (e) => {
    if (interactive(e.target)) return
    live.current.yawT = 0
    live.current.pitchT = 0
  }
  const toggleCloser = () => {
    const next = !closer
    setCloser(next)
    live.current.viewT = next ? 1 : 0
  }

  const flapPoly = (inset) => {
    const tipY = EH * 0.6 - inset
    const pts = ['0px 0px', EW.toFixed(1) + 'px 0px']
    pts.push(...tornEdge(EW - inset, inset * 0.3, EW / 2, tipY, 26, W * 0.004, 7))
    pts.push((EW / 2).toFixed(1) + 'px ' + tipY.toFixed(1) + 'px')
    pts.push(...tornEdge(EW / 2, tipY, inset, inset * 0.3, 26, W * 0.004, 19))
    return 'polygon(' + pts.join(',') + ')'
  }
  const pocketPoly =
    'polygon(0px 0px,' + (EW / 2).toFixed(1) + 'px ' + (EH * 0.5).toFixed(1) + 'px,' + EW.toFixed(1) + 'px 0px,' +
    EW.toFixed(1) + 'px ' + EH.toFixed(1) + 'px,0px ' + EH.toFixed(1) + 'px)'
  const sealD = W * 0.2
  const sealY = -EH / 2 + EH * 0.56
  const crack = (top) => {
    const pts = tornEdge(0, sealD * 0.46, sealD, sealD * 0.54, 9, sealD * 0.05, 31)
    const line = ['0px ' + (sealD * 0.46).toFixed(1) + 'px', ...pts, sealD.toFixed(1) + 'px ' + (sealD * 0.54).toFixed(1) + 'px']
    return top
      ? 'polygon(0px 0px,' + sealD.toFixed(1) + 'px 0px,' + line.slice().reverse().join(',') + ')'
      : 'polygon(' + line.join(',') + ',' + sealD.toFixed(1) + 'px ' + sealD.toFixed(1) + 'px,0px ' + sealD.toFixed(1) + 'px)'
  }

  const sheet = (bleed) => (
    <img
      src={SITE + ART.sheet.src}
      alt=""
      width={Math.round(W)}
      height={Math.round(h * 1.1)}
      draggable={false}
      style={{
        position: 'absolute',
        left: 0,
        width: W,
        height: h * 1.1,
        maxWidth: 'none',
        top: bleed === 'top' ? -h * 0.1 : 0,
        filter: 'hue-rotate(215deg) saturate(.85) brightness(1.12)',
      }}
    />
  )

  const vars = {
    '--spl-ink': INK,
    '--spl-muted': MUTED,
    '--spl-paper': PAPER,
    '--spl-brand': BRAND,
    '--spl-gold': GOLD,
    '--spl-sky': SKY,
    '--spl-error': ERROR,
    '--spl-wall-hi': WALL_HI,
    '--spl-wall-lo': WALL_LO,
    // Type scales off the card width. A phone card is far narrower than a
    // desktop one, so it gets a slightly larger unit to stay readable.
    '--spl-u': (W / (narrow ? 84 : 100)).toFixed(3) + 'px',
    '--spl-g': 'clamp(16px, 3cqw, 32px)',
    '--spl-blur': Math.round(W * 0.04) + 'px',
  }

  const leafEnv = { opacity: 'var(--spl-env-o)' }

  return (
    <div
      ref={rootRef}
      className={'spl-root' + (className ? ' ' + className : '')}
      style={{ height, width: '100%', ...vars }}
    >
      <style>{CSS}</style>
      <div className="spl-wall" aria-hidden="true" />
      <div className="spl-bloom a" aria-hidden="true" />
      <div className="spl-bloom b" aria-hidden="true" />
      <svg className="spl-grain" aria-hidden="true">
        <filter id={uid + 'g'}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 0.28  0 0 0 0 0.2  0 0 0 0 0.42  0 0 0 0.4 0" />
        </filter>
        <rect width="100%" height="100%" filter={'url(#' + uid + 'g)'} />
      </svg>

      <div
        ref={stageRef}
        className="spl-stage"
        style={{ perspective: Math.round(W * 4.4) + 'px', perspectiveOrigin: '50% 42%' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
        onDoubleClick={onDoubleClick}
        onFocusCapture={() => {
          // Typing takes priority over the tilt: straighten the card so the
          // keyboard doesn't sit over a skewed form.
          live.current.yawT = 0
          live.current.pitchT = 0
        }}
      >
        <div ref={worldRef} className="spl-world">
          <div ref={shadowRef} className="spl-g" aria-hidden="true">
            <div ref={shadowCardRef} className="spl-g">
              <div ref={shadowLidRef} className="spl-g">
                <div className="spl-shadow" style={{ left: -W / 2, top: -h, width: W, height: h }} />
              </div>
              <div className="spl-g" style={{ transform: 'rotateX(' + FOLD_OPEN + 'deg)' }}>
                <div className="spl-shadow" style={{ left: -W / 2, top: 0, width: W, height: h }} />
              </div>
            </div>
          </div>

          <div ref={envRef} className="spl-g">
            <div
              className="spl-shadow"
              aria-hidden="true"
              style={{
                ...leafEnv,
                left: -EW / 2 + W * 0.05,
                top: -EH / 2 + W * 0.06,
                width: EW,
                height: EH,
                transform: 'translateZ(' + (-W * 0.3).toFixed(1) + 'px)',
              }}
            />
            <div
              className="spl-face"
              aria-hidden="true"
              style={{ ...leafEnv, left: -EW / 2, top: -EH / 2, width: EW, height: EH, transform: 'translateZ(-2px)' }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(165deg,#F2ECFF,#DDD2FA 58%,#C6B6EF)',
                }}
              />
              <div
                className="spl-shade"
                style={{ background: 'radial-gradient(80% 65% at 40% 20%,rgba(255,255,255,.75),transparent 72%)' }}
              />
              <div className="spl-shade" style={{ background: 'linear-gradient(180deg,rgba(43,17,96,.02),rgba(43,17,96,.22))' }} />
            </div>
            <div
              className="spl-face"
              aria-hidden="true"
              style={{
                ...leafEnv,
                left: -EW / 2,
                top: -EH / 2,
                width: EW,
                height: EH,
                transform: 'translateZ(3px)',
                clipPath: pocketPoly,
              }}
            >
              <img
                className="spl-fill"
                src={SITE + ART.kraft}
                alt=""
                draggable={false}
                style={{ maxWidth: 'none', filter: 'hue-rotate(215deg) saturate(.9) brightness(1.16)' }}
              />
              <div
                className="spl-shade"
                style={{
                  background:
                    'linear-gradient(' + Math.round(Math.atan2(EH, EW / 2) * 180 / Math.PI) + 'deg,transparent 49.6%,rgba(59,27,134,.14) 50%,rgba(255,255,255,.22) 50.6%,transparent 52%),' +
                    'linear-gradient(-' + Math.round(Math.atan2(EH, EW / 2) * 180 / Math.PI) + 'deg,transparent 49.6%,rgba(59,27,134,.14) 50%,rgba(255,255,255,.22) 50.6%,transparent 52%),' +
                    'radial-gradient(90% 70% at 35% 25%,rgba(255,255,255,.35),transparent 70%),linear-gradient(180deg,transparent 60%,rgba(43,17,96,.14))',
                }}
              />
            </div>

            <div ref={flapRef} className="spl-g">
              <div
                className="spl-face"
                aria-hidden="true"
                style={{ ...leafEnv, left: -EW / 2, top: 0, width: EW, height: EH * 0.62 }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    clipPath: flapPoly(0),
                    background: 'linear-gradient(135deg,#CFE4FF,#4C8DFF 45%,#E6F0FF 70%,#6FA8FF)',
                  }}
                />
                <div style={{ position: 'absolute', inset: 0, clipPath: flapPoly(W * 0.008) }}>
                  <img
                    className="spl-fill"
                    src={SITE + ART.kraft}
                    alt=""
                    draggable={false}
                    style={{ maxWidth: 'none', objectPosition: '50% 0%', filter: 'hue-rotate(215deg) saturate(.85) brightness(1.2)' }}
                  />
                  <div className="spl-shade" style={{ background: 'linear-gradient(180deg,rgba(255,255,255,.35),rgba(43,17,96,.08))' }} />
                </div>
                <div
                  style={{
                    position: 'absolute',
                    left: EW / 2 - sealD / 2,
                    top: EH * 0.56 - sealD / 2,
                    width: sealD,
                    height: sealD,
                    clipPath: crack(true),
                  }}
                >
                  <img
                    src={SITE + ART.seal.src}
                    alt=""
                    width={Math.round(sealD)}
                    height={Math.round(sealD)}
                    draggable={false}
                    style={{
                      width: sealD,
                      height: sealD,
                      maxWidth: 'none',
                      filter: 'hue-rotate(215deg) saturate(1.25) brightness(1.02) drop-shadow(1px 2px 2px rgba(43,17,96,.35))',
                    }}
                  />
                </div>
              </div>
              <div
                className="spl-face"
                aria-hidden="true"
                style={{
                  ...leafEnv,
                  left: -EW / 2,
                  top: 0,
                  width: EW,
                  height: EH * 0.62,
                  transform: 'rotateY(180deg)',
                  clipPath: flapPoly(0),
                }}
              >
                <div className="spl-shade" style={{ background: 'linear-gradient(0deg,rgba(43,17,96,.18),transparent 60%)' }} />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(165deg,#F3EDFF,#E1D7FB 55%,#CDBFF2)',
                  }}
                />
                <div
                  className="spl-shade"
                  style={{ background: 'radial-gradient(70% 60% at 45% 25%,rgba(255,255,255,.7),transparent 72%)' }}
                />
              </div>
            </div>

            <div ref={sealLoRef} className="spl-g" style={{ left: -sealD / 2, top: sealY - sealD / 2 }}>
              <div className="spl-face" aria-hidden="true" style={{ ...leafEnv, left: 0, top: 0, width: sealD, height: sealD, clipPath: crack(false) }}>
                <img
                  src={SITE + ART.seal.src}
                  alt=""
                  width={Math.round(sealD)}
                  height={Math.round(sealD)}
                  draggable={false}
                  style={{ width: sealD, height: sealD, maxWidth: 'none', filter: 'hue-rotate(215deg) saturate(1.25) brightness(1.02)' }}
                />
              </div>
            </div>

            <button
              type="button"
              className="spl-seal-btn"
              aria-label="Break the seal and open the letter"
              disabled={opened}
              tabIndex={opened ? -1 : 0}
              onClick={() => play(1)}
              style={{
                left: -sealD * 0.55,
                top: sealY - sealD * 0.55,
                width: sealD * 1.1,
                height: sealD * 1.1,
                transform: 'translateZ(6px)',
                pointerEvents: opened ? 'none' : 'auto',
              }}
            />
          </div>

          <div ref={cardRef} className="spl-g" data-live={opened ? '1' : '0'}>
            <div ref={lidRef} className="spl-g">
              <div className="spl-face" style={{ left: -W / 2, top: -h, width: W, height: h }}>
                {sheet('bottom')}
                <div
                  className="spl-shade"
                  style={{
                    background:
                      'radial-gradient(70% 60% at 52% 92%,rgba(180,205,255,.45),transparent 70%),linear-gradient(180deg,rgba(255,255,255,0) 70%,rgba(43,17,96,var(--spl-crease)))',
                  }}
                />
                {false && STARS.map(([x, y, s, n, d], i) => {
                  const st = ART.stars[n]
                  return (
                    <img
                      key={i}
                      className="spl-star"
                      src={SITE + st.src}
                      alt=""
                      draggable={false}
                      width={Math.round(W * s)}
                      height={Math.round(W * s)}
                      style={{
                        left: W * x,
                        top: h * y,
                        width: W * s,
                        height: W * s,
                        maxWidth: 'none',
                        animationDelay: d + 's',
                        opacity: 'var(--spl-stars)',
                      }}
                    />
                  )
                })}
                <button
                  type="button"
                  className="spl-close"
                  aria-label="Close the letter"
                  tabIndex={opened ? 0 : -1}
                  disabled={!opened}
                  onClick={() => play(-1)}
                  style={{ right: W * 0.03, top: W * 0.03, width: W * 0.075, height: W * 0.075 }}
                >
                  <svg width={W * 0.034} height={W * 0.034} viewBox="0 0 10 10" aria-hidden="true">
                    <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              <div
                className="spl-face"
                aria-hidden="true"
                style={{ left: -W / 2, top: -h, width: W, height: h, transform: 'rotateX(180deg)' }}
              >
                {sheet('top')}
                <div className="spl-cover">
                  <span className="spl-mono">{(name || 'T').charAt(0)}</span>
                  <span className="spl-name">{name}</span>
                  <span className="spl-issue">{issue}</span>
                </div>
              </div>
            </div>

            {ART.layers.map((ly, i) => {
              const lw = W * ly.wf
              const lh = (lw * ly.h) / ly.w
              return (
                <div
                  key={ly.src}
                  ref={(el) => {
                    layerRefs.current[i] = el
                  }}
                  className="spl-face"
                  aria-hidden="true"
                  style={{
                    left: -lw / 2 + ly.x * W,
                    top: -lh,
                    width: lw,
                    height: lh,
                    overflow: 'visible',
                    transformOrigin: '50% 100%',
                    opacity: 0,
                  }}
                >
                  <img
                    src={SITE + ly.src}
                    alt=""
                    width={Math.round(lw)}
                    height={Math.round(lh)}
                    draggable={false}
                    style={{
                      width: lw,
                      height: lh,
                      maxWidth: 'none',
                      filter: 'hue-rotate(215deg) saturate(.75) brightness(1.22)',
                    }}
                  />
                </div>
              )
            })}

            <div className="spl-g" style={{ transform: 'rotateX(' + FOLD_OPEN + 'deg)' }}>
              <div className="spl-face" style={{ left: -W / 2, top: 0, width: W, height: h }}>
                {sheet('top')}
                <div
                  className="spl-shade"
                  style={{ background: 'linear-gradient(180deg,rgba(43,17,96,var(--spl-crease)),rgba(43,17,96,0) 14%)' }}
                />
                <div ref={copyRef} className="spl-copy" style={{ top: h * (narrow ? 0.21 : 0.175), opacity: 0 }}>
                  <div className="spl-panel" data-on="1">
                    <p className="spl-eyebrow">· {done ? doneEyebrow : eyebrow} ·</p>
                    <h2 className="spl-head" style={done ? { maxWidth: '14em' } : undefined}>
                      {done ? doneHeadline : headline}
                    </h2>
                    {done ? null : <p className="spl-body">{body}</p>}
                    {done ? doneContent : children}
                  </div>
                </div>
              </div>
              <div
                className="spl-face"
                aria-hidden="true"
                style={{ left: -W / 2, top: 0, width: W, height: h, transform: 'rotateX(180deg)' }}
              >
                {sheet('bottom')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div ref={chromeRef} className="spl-chrome" style={{ '--spl-chrome': 0 }}>
        <span className="spl-label" style={{ opacity: closer ? 0 : 1 }}>{name} · review</span>
        <span className="spl-hint" aria-live="polite" style={{ opacity: closer ? 0 : opened ? 'var(--spl-chrome)' : 1 }}>
          {opened ? 'Hold and drag to tilt the card' : 'Press the seal to open'}
        </span>
        <button
          type="button"
          className="spl-pill"
          onClick={toggleCloser}
          aria-pressed={closer}
          disabled={!opened}
          tabIndex={opened ? 0 : -1}
          style={{ opacity: 'var(--spl-chrome)', pointerEvents: opened ? 'auto' : 'none' }}
        >
          {closer ? 'Step back' : 'Look closer'}
        </button>
      </div>
    </div>
  )
}

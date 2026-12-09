'use client'

/* Liquid Toggle — "Surface Tension".

   Ported from the Nimbus UI component to plain JavaScript so it can live in
   this codebase without TypeScript, shadcn or any extra package. The knob is a
   drop of water: drag it and it stretches, grows a neck, then lets go and snaps
   across, shedding droplets that merge back with a ripple. The track fills with
   water behind it. Tap, drag, Space/Enter or the arrow keys all work.

   The water is drawn by a tiny WebGL shader that pauses off-screen; without
   WebGL the CSS drop in the module stylesheet takes over. Only the glass tint
   is rethemed for TrustDrop — the water is violet rather than cyan to sit with
   the rest of the product.

   Mount one per page. Each instance owns its own canvas, but they are small and
   only animate while busy (or while WebGL ambient waves are on screen). */

import * as React from 'react'
import styles from './LiquidGlassToggle.module.css'

const cx = (...names) => names.filter(Boolean).join(' ')

/* Layout effects warn during server rendering, so fall back to a plain effect
   on the server (where there is nothing to measure anyway). */
const useIsoLayoutEffect = typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect

/* ---------- icons ---------- */

function icon(paths) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="100%"
      height="100%"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths}
    </svg>
  )
}

/* Inline so the switch never needs an icon library. */
export const NimbusToggleIcons = {
  sun: icon(
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.8v2.1M12 19.1v2.1M2.8 12h2.1M19.1 12h2.1M5.5 5.5 7 7M17 17l1.5 1.5M5.5 18.5 7 17M17 7l1.5-1.5" />
    </>
  ),
  moon: icon(<path d="M20 14.6A8.3 8.3 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6Z" />),
  check: icon(<path d="m5 12.5 4.5 4.5L19 7.5" />),
  close: icon(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />),
}

/* ---------- the water shader (drop + track fill + ripples) ---------- */

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`

const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uDpr;uniform float uS;uniform float uTime;uniform vec4 uPill;uniform vec4 uFill;
uniform vec4 uBlob[6];uniform float uSy[6];uniform vec4 uRip[6];uniform vec3 uMouse;uniform float uDark;uniform float uAmb;uniform float uK;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sdCap(vec2 p,vec4 B,float sy){p-=B.xy;p.y/=sy;p.x=max(abs(p.x)-B.z,0.);return(length(p)-B.w)*min(1.,sy);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float dropD(vec2 p){float d=1e4;for(int i=0;i<6;i++){if(uBlob[i].w>.5){d=smin(d,sdCap(p,uBlob[i],uSy[i]),uK);}}return d;}
float pillD(vec2 p){vec2 h=uPill.zw*.5;return sdRB(p-uPill.xy-h,h,h.y);}
float fillD(vec2 p){float w=(sin(p.y*.3+uTime*5.)+.6*sin(p.y*.17-uTime*3.3))*uFill.y;float f=smin(p.x-uFill.x-w,dropD(p)+3.+(1.-uFill.z)*60.,9.);return max(pillD(p)+2.,f);}
float lens(float d,float w){float t=clamp(-d/w,0.,1.);return sqrt(1.-(1.-t)*(1.-t));}
float waves(vec2 p){float w=0.;
 for(int i=0;i<6;i++){vec4 R=uRip[i];if(R.w>0.){float x=length(p-R.xy)-R.z*240.;w+=R.w*exp(-R.z*1.7)*sin(x*.3)*exp(-x*x/700.);}}
 vec2 m=p-uMouse.xy;w+=uMouse.z*3.6*exp(-dot(m,m)/1000.);
 w+=uAmb*(sin(p.x*.05+uTime*1.2)*.45+sin(p.x*.13-uTime*.85+p.y*.2)*.25);return w;}
float H(vec2 p){float dp=pillD(p);return lens(dp,uPill.w*.36)*2.4+lens(fillD(p),9.)*2.2+lens(dropD(p),11.)*7.5+waves(p)*smoothstep(0.,7.,-dp);}
float caus(vec2 p,float t){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.1+t),cos(q.x*1.3-t*.7))*.6;c+=1./(1.+16.*abs(sin(q.x)*sin(q.y)));}return c/3.;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr/uS;
 float dp=pillD(p);float dd=dropD(p);float fd=fillD(p);
 float h0=H(p);vec3 n=normalize(vec3(h0-H(p+vec2(1.,0.)),h0-H(p+vec2(0.,1.)),1.));
 vec3 V=vec3(0.,0.,1.);
 float spec=pow(max(dot(reflect(-normalize(vec3(-.45,-.8,.85)),n),V),0.),70.);
 float spec2=pow(max(dot(reflect(-normalize(vec3(.6,.75,.7)),n),V),0.),22.)*.3;
 float fres=clamp((1.-n.z)*4.,0.,1.);
 vec3 irid=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+fres*.85+p.x*.0028+uTime*.035));
 float pm=smoothstep(1.,-1.,dp);float dm=smoothstep(1.,-1.,dd)*smoothstep(1.,-2.,dp);
 /* water in the track */
 float fm=smoothstep(1.,-1.,fd)*pm;
 float depth=clamp((p.y-uPill.y)/uPill.w,0.,1.);
 vec3 wc=mix(mix(vec3(.73,.65,1.),vec3(.43,.23,.92),depth),mix(vec3(.62,.52,1.),vec3(.29,.12,.77),depth),uDark);
 float cw=caus((p+n.xy*8.)*.09,uTime*.8);
 wc+=vec3(.88,.84,1.)*smoothstep(.55,1.,cw)*.32;
 wc=mix(wc,vec3(1.),fm*(1.-smoothstep(0.,2.5,-fd))*.7);
 float wa=fm*(.78+.1*uDark);
 vec3 c=wc*wa;float a=wa;
 /* drop shadow */
 float sh=smoothstep(9.,-9.,dropD(p-vec2(0.,5.)))*(1.-dm)*pm*(.2+.1*uDark);
 c=vec3(.10,.03,.28)*sh+c*(1.-sh);a=sh+a*(1.-sh);
 /* glass rim */
 float pa=clamp(pm*(fres*.5+spec*.9+spec2),0.,1.);
 c=mix(vec3(1.),irid,.5*fres)*pa+c*(1.-pa);a=pa+a*(1.-pa);
 /* the drop */
 float th=lens(dd,11.);
 float cs=caus((p+n.xy*th*18.)*.085,uTime*.9);
 vec3 tint=mix(vec3(.94,.92,1.),vec3(.87,.84,1.),uDark);
 float rim=dm*(1.-smoothstep(0.,8.,-dd));
 float cres=dm*smoothstep(.12,.55,dot(n.xy,normalize(vec2(.55,.85))))*smoothstep(0.,3.,-dd);
 float body=.5+.5*clamp(-n.y*3.,-1.,1.);
 float da=dm*(mix(.62,.76,uDark)+.18*body);vec3 dc=mix(tint,vec3(1.),body*.6);
 float la=rim*.3;vec3 lc=mix(vec3(.34,.14,.78),vec3(.48,.28,.98),uDark);dc=lc*la+dc*da*(1.-la);da=la+da*(1.-la);
 la=clamp(cres*.7+smoothstep(.6,1.,cs)*.28*th*dm,0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=clamp(dm*(spec*1.2+spec2*.5),0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=dm*smoothstep(-2.,0.,dd)*.4;dc=mix(vec3(1.),irid,.35)*la+dc*(1.-la);da=la+da*(1.-la);
 c=dc+c*(1.-da);a=da+a*(1.-da);
 gl_FragColor=vec4(c,a);
}`

/* ---------- geometry and state ---------- */

function geometry(size) {
  const h = Math.max(20, Math.round(size))
  const w = Math.round(h * 2.1)
  const pad = h * 0.1
  const r = h / 2 - pad
  const PAD = Math.round(h * 0.45)
  return { w, h, pad, r, PAD, xOff: PAD + pad + r, xOn: PAD + w - pad - r, cy: PAD + h / 2, S: r / 21 }
}

function makeState() {
  return {
    a: { x: 0, v: 0 },
    b: { x: 0, v: 0 },
    lead: 0,
    lagUntil: 0,
    sy: { s: 1, v: 0 },
    q: 0,
    qT: 0,
    sats: [],
    rips: [],
    fill: { x: 0, v: 0 },
    on: false,
    g: geometry(40),
    mouse: { x: 0, y: 0, s: 0, on: false },
    drag: { id: -1, startX: 0, grab: 0, moved: false, x: 0 },
    suppressClick: false,
    moving: false,
    split: false,
    ready: false,
    visible: true,
    reduce: false,
    raf: 0,
    last: 0,
    time: 0,
    glc: null,
  }
}

function initGL(canvas) {
  let gl = null
  try {
    gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false })
  } catch {
    return null
  }
  if (!gl) return null

  const shader = (type, src) => {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
  }

  const vs = shader(gl.VERTEX_SHADER, VERT)
  const fs = shader(gl.FRAGMENT_SHADER, FRAG)
  const program = gl.createProgram()
  if (!vs || !fs || !program) return null
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null

  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

  const u = {}
  for (const n of ['uRes', 'uDpr', 'uS', 'uTime', 'uPill', 'uFill', 'uBlob', 'uSy', 'uRip', 'uMouse', 'uDark', 'uAmb', 'uK']) {
    u[n] = gl.getUniformLocation(program, n)
  }
  return { gl, u }
}

/* ---------- the switch ---------- */

export function LiquidToggle({
  checked,
  defaultChecked = false,
  onCheckedChange,
  tone = 'light',
  size = 40,
  icons,
  disabled = false,
  sound = false,
  label = 'Toggle',
  title,
  name,
  value = 'on',
  id,
  className,
  style,
}) {
  const [inner, setInner] = React.useState(defaultChecked)
  const current = checked ?? inner
  const [, bump] = React.useReducer((n) => n + 1, 0)

  const btnRef = React.useRef(null)
  const canvasRef = React.useRef(null)
  const knobRef = React.useRef(null)
  const fillRef = React.useRef(null)
  const iconRef = React.useRef(null)
  const audio = React.useRef(null)

  /* The physics state is mutable by design (springs stepped every frame), so it
     lives in a ref. React never renders from it. */
  const stRef = React.useRef(null)
  if (stRef.current == null) stRef.current = makeState()

  /* Starts as "off" so the CSS drop is what the server paints and what anybody
     without WebGL keeps. The effect flips it to "on" only after the first water
     frame has been drawn, so the two never flicker against each other. */
  const [glMode, setGlMode] = React.useState('off')

  /* Tone and callbacks live in refs so the render loop stays identity-stable;
     they are written after render, never during it. */
  const darkRef = React.useRef(tone === 'dark' ? 1 : 0)
  const cbRef = React.useRef({ onCheckedChange, controlled: checked !== undefined, sound })

  const g = geometry(size)
  const hasIcons = Boolean(icons && (icons.off || icons.on))

  /* ---- drawing ---- */

  const draw = React.useCallback(() => {
    const s = stRef.current
    const G = s.g
    const head = s.lead === 0 ? s.a : s.b
    const tail = s.lead === 0 ? s.b : s.a
    const sep = Math.abs(head.x - tail.x)
    const thin = Math.min(sep / (1.7 * G.r), 1)

    if (s.glc) {
      const { gl: c, u } = s.glc
      const S = G.S
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      c.viewport(0, 0, c.drawingBufferWidth, c.drawingBufferHeight)
      c.uniform2f(u.uRes, G.w + G.PAD * 2, G.h + G.PAD * 2)
      c.uniform1f(u.uDpr, dpr)
      c.uniform1f(u.uS, S)
      c.uniform1f(u.uTime, s.time)
      c.uniform4f(u.uPill, G.PAD / S, G.PAD / S, G.w / S, G.h / S)

      const amp = s.reduce ? 0 : Math.min((Math.abs(s.fill.v) / S) * 0.004, 2.6) + 0.35
      const fz = Math.max(0, Math.min(1, (s.fill.x - G.PAD) / G.w))
      c.uniform4f(u.uFill, s.fill.x / S, amp, fz, 0)

      const blobs = new Float32Array(24)
      const sy = new Float32Array(6).fill(1)
      blobs.set(
        [
          head.x / S,
          G.cy / S,
          (s.q * (1 - 0.25 * thin)) / S,
          (G.r * (1 - 0.12 * thin)) / S,
          tail.x / S,
          G.cy / S,
          (s.q * (1 - 0.8 * thin)) / S,
          (G.r * (1 - 0.55 * thin)) / S,
        ],
        0
      )
      sy[0] = sy[1] = s.sy.s
      s.sats.slice(0, 4).forEach((d, i) => blobs.set([d.x / S, d.y / S, 0, d.r / S], 8 + i * 4))
      c.uniform4fv(u.uBlob, blobs)
      c.uniform1fv(u.uSy, sy)

      const rips = new Float32Array(24)
      s.rips.slice(-6).forEach((p, i) => rips.set([p.x / S, p.y / S, p.age, p.amp], i * 4))
      c.uniform4fv(u.uRip, rips)

      c.uniform3f(u.uMouse, s.mouse.x / S, s.mouse.y / S, s.mouse.s)
      c.uniform1f(u.uDark, darkRef.current)
      c.uniform1f(u.uAmb, s.reduce ? 0 : 1)
      c.uniform1f(u.uK, 10)
      c.clearColor(0, 0, 0, 0)
      c.clear(c.COLOR_BUFFER_BIT)
      c.drawArrays(c.TRIANGLES, 0, 3)
    } else {
      if (knobRef.current) {
        const left = Math.min(head.x, tail.x) - s.q - G.r - G.PAD
        knobRef.current.style.width = `${sep + 2 * (s.q + G.r)}px`
        knobRef.current.style.top = `${G.pad}px`
        knobRef.current.style.height = `${G.r * 2}px`
        knobRef.current.style.transform = `translateX(${left}px) scaleY(${s.sy.s})`
      }
      if (fillRef.current) {
        fillRef.current.style.width = `${Math.max(0, Math.min(G.w - 4, s.fill.x - G.PAD - 2))}px`
      }
    }

    const ic = iconRef.current
    if (ic) {
      const cx = head.x * 0.7 + tail.x * 0.3
      const t = Math.max(0, Math.min(1, (cx - G.xOff) / (G.xOn - G.xOff)))
      const box = G.r * 1.05
      ic.style.width = ic.style.height = `${box}px`
      /* The icon rolls with the drop and is upright again at each end. */
      const roll = (x) => (s.reduce ? 0 : ((cx - x) / G.r) * 57.3)
      ic.style.transform = `translate(${cx - G.PAD - box / 2}px,${G.cy - G.PAD - box / 2}px) scale(${
        s.sy.s * (1 + (s.q / G.r) * 0.25)
      },${1 / s.sy.s})`

      const [off, on] = Array.from(ic.children)
      /* Swap without overlap: one shrinks away, then the other grows in. */
      const a = 1 - Math.max(0, Math.min(1, (t - 0.25) / 0.3))
      const b = Math.max(0, Math.min(1, (t - 0.5) / 0.3))
      if (off) {
        off.style.opacity = String(a)
        off.style.transform = `rotate(${roll(G.xOff)}deg) scale(${0.4 + 0.6 * a})`
      }
      if (on) {
        on.style.opacity = String(b)
        on.style.transform = `rotate(${roll(G.xOn)}deg) scale(${0.4 + 0.6 * b})`
      }
    }
  }, [])

  /* ---- physics ---- */

  const step = React.useCallback((dt, now) => {
    const s = stRef.current
    const G = s.g
    const S = G.S
    s.time += dt
    s.q += (s.qT - s.q) * Math.min(1, dt * 14)

    const home = s.on ? G.xOn : G.xOff
    const dragging = s.drag.id !== -1 && s.drag.moved
    const hT = dragging ? s.drag.x : home
    const bodies = [s.a, s.b]
    const fillT = s.on ? G.PAD + G.w + 6 : G.PAD - 6
    let still = true

    if (s.reduce) {
      s.a.x = s.b.x = hT
      s.a.v = s.b.v = 0
      s.sy.s = 1
      s.sy.v = 0
      s.sats = []
      s.fill.x = fillT
      s.fill.v = 0
    } else {
      bodies.forEach((B, i) => {
        const lead = i === s.lead
        /* The tail is held by surface tension near home while the head is
           pulled away. */
        const T = lead ? hT : dragging ? home + (hT - home) * 0.06 : home
        const k = lead ? 260 : dragging ? 150 : 72
        const c = lead ? 28 : 13
        const f = !lead && now < s.lagUntil ? 0.06 : 1
        B.v += (k * (T - B.x) - c * B.v) * dt * f
        B.x += B.v * dt
        const lo = G.xOff + s.q - 2
        const hi = G.xOn - s.q + 2
        if (B.x < lo || B.x > hi) {
          s.sy.v -= Math.min(Math.abs(B.v) / S, 900) * 0.0018
          B.x = Math.max(lo, Math.min(hi, B.x))
          B.v *= -0.25
        }
        if (Math.abs(T - B.x) > 0.3 || Math.abs(B.v) > 3) still = false
      })

      const L = bodies[s.lead]
      const syT = 1 - 0.18 * Math.min(Math.abs(L.v) / S / 1500, 1)
      s.sy.v += (280 * (syT - s.sy.s) - 9 * s.sy.v) * dt
      s.sy.s += s.sy.v * dt
      if (Math.abs(s.sy.s - 1) > 0.002 || Math.abs(s.sy.v) > 0.02) still = false

      /* Break the neck: droplets pinch off between head and tail. */
      const sep = Math.abs(s.a.x - s.b.x)
      if (!s.split && (s.moving || dragging) && sep > G.r * 1.6) {
        s.split = true
        const lo = bodies[1 - s.lead]
        const hi = bodies[s.lead]
        ;[0.38, 0.62].forEach((t, j) => {
          s.sats.push({
            x: lo.x + (hi.x - lo.x) * t,
            y: G.cy + (Math.random() - 0.5) * G.r * 0.4,
            vx: (lo.v + hi.v) * 0.4,
            vy: (Math.random() - 0.5) * 50 * S,
            r: G.r * (0.36 - j * 0.06),
            k: 60 + Math.random() * 70,
          })
        })
      }

      const sink = bodies[s.lead].x
      s.sats = s.sats.filter((d) => {
        d.vx += (d.k * (sink - d.x) - 9 * d.vx) * dt
        d.vy += (90 * (G.cy - d.y) - 7 * d.vy) * dt
        d.x += d.vx * dt
        d.y += d.vy * dt
        d.x = Math.max(G.xOff - G.r + d.r, Math.min(G.xOn + G.r - d.r, d.x))
        d.y = Math.max(G.cy - G.r + d.r, Math.min(G.cy + G.r - d.r, d.y))
        if (Math.abs(sink - d.x) < G.r * 0.55) d.r -= dt * 30 * S
        return d.r > 0.6 * S
      })
      if (s.sats.length) still = false

      /* The water follows a little behind the drop. */
      s.fill.v += (70 * (fillT - s.fill.x) - 12 * s.fill.v) * dt
      s.fill.x += s.fill.v * dt
      if (Math.abs(fillT - s.fill.x) > 0.3 || Math.abs(s.fill.v) > 2) still = false
    }

    if (dragging) still = false
    if (s.moving && still) {
      s.moving = false
      if (!s.reduce) s.rips.push({ x: home, y: G.cy, age: 0, amp: s.split ? 1.1 : 0.6 })
    }
    s.rips.forEach((p) => (p.age += dt))
    s.rips = s.rips.filter((p) => p.age < 2.4)
    s.mouse.s += ((s.mouse.on ? 1 : 0) - s.mouse.s) * Math.min(1, dt * 7)
  }, [])

  const loop = React.useCallback(() => {
    const s = stRef.current
    if (s.raf) return
    s.last = performance.now()
    const tick = (now) => {
      const dt = Math.min((now - s.last) / 1000, 1 / 30)
      s.last = now
      step(dt, now)
      draw()
      const busy =
        s.moving ||
        s.drag.id !== -1 ||
        s.rips.length > 0 ||
        s.sats.length > 0 ||
        s.mouse.s > 0.01
      /* Without a shader there is nothing ambient to play, so idle stops dead
         instead of re-drawing the same static frame forever. */
      const ambient = !s.reduce && Boolean(s.glc)
      if (s.visible && (busy || ambient)) s.raf = requestAnimationFrame(tick)
      else s.raf = 0
    }
    s.raf = requestAnimationFrame(tick)
  }, [draw, step])

  /* ---- optional sound ---- */

  const plip = (up) => {
    if (!cbRef.current.sound) return
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      const ctx = audio.current || (audio.current = new AC())
      const t = ctx.currentTime
      const o = ctx.createOscillator()
      const gn = ctx.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(up ? 460 : 620, t)
      o.frequency.exponentialRampToValueAtTime(up ? 1500 : 380, t + 0.08)
      gn.gain.setValueAtTime(0.0001, t)
      gn.gain.exponentialRampToValueAtTime(0.15, t + 0.008)
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
      o.connect(gn).connect(ctx.destination)
      o.start(t)
      o.stop(t + 0.18)
    } catch {
      /* audio is optional */
    }
  }

  /* Move the water to a state (animated unless reduced motion). */
  const goTo = React.useCallback(
    (on, lag = true) => {
      const s = stRef.current
      if (s.on === on) return
      s.on = on
      const target = on ? s.g.xOn : s.g.xOff
      s.lead = Math.abs(target - s.a.x) >= Math.abs(target - s.b.x) ? 0 : 1
      if (lag) s.lagUntil = performance.now() + 90
      s.moving = true
      s.split = false
      loop()
    },
    [loop]
  )

  /* The user changed the value (tap, key, drag snap). */
  const commit = (on) => {
    const s = stRef.current
    if (s.on === on) return
    goTo(on, s.drag.id === -1)
    plip(on)
    try {
      if (navigator.vibrate && s.drag.id !== -1) navigator.vibrate(8)
    } catch {
      /* optional */
    }
    if (!cbRef.current.controlled) setInner(on)
    if (cbRef.current.onCheckedChange) cbRef.current.onCheckedChange(on)
    bump()
  }

  /* ---- setup ---- */

  React.useEffect(() => {
    const s = stRef.current

    s.reduce = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)

    const cv = canvasRef.current
    const glc = cv ? initGL(cv) : null
    s.glc = glc
    if (glc) {
      draw()
      setGlMode('on')
    } else {
      setGlMode('off')
    }

    const lost = (event) => {
      event.preventDefault()
      s.glc = null
      setGlMode('off')
      loop()
    }
    if (cv) cv.addEventListener('webglcontextlost', lost)

    let io = null
    if (typeof IntersectionObserver !== 'undefined' && btnRef.current) {
      io = new IntersectionObserver(([entry]) => {
        s.visible = entry.isIntersecting
        if (s.visible) loop()
      })
      io.observe(btnRef.current)
    }

    const onVisibility = () => {
      s.visible = document.visibilityState === 'visible'
      if (s.visible) loop()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      if (cv) cv.removeEventListener('webglcontextlost', lost)
      if (io) io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(s.raf)
      s.raf = 0
      s.glc = null
    }
  }, [draw, loop])

  /* geometry (size) */

  useIsoLayoutEffect(() => {
    const s = stRef.current
    s.g = geometry(size)
    const G = s.g
    if (!s.ready) {
      s.on = current
      s.ready = true
    }
    s.a.x = s.b.x = s.on ? G.xOn : G.xOff
    s.a.v = s.b.v = 0
    s.fill.x = s.on ? G.PAD + G.w + 6 : G.PAD - 6

    const cv = canvasRef.current
    if (cv) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const W = G.w + G.PAD * 2
      const H = G.h + G.PAD * 2
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      cv.style.width = `${W}px`
      cv.style.height = `${H}px`
      cv.style.left = `${-G.PAD}px`
      cv.style.top = `${-G.PAD}px`
    }

    draw()
    loop()
  }, [size, draw, loop])

  /* Keep the latest props available to the pointer/key handlers without
     rebuilding them (or the animation loop) on every render. */
  React.useEffect(() => {
    cbRef.current = { onCheckedChange, controlled: checked !== undefined, sound }
  })

  /* Follow the controlled / uncontrolled value. */
  React.useEffect(() => {
    if (stRef.current.drag.id === -1) goTo(current)
  })

  React.useEffect(() => {
    darkRef.current = tone === 'dark' ? 1 : 0
    loop()
  }, [tone, hasIcons, loop])

  /* ---- interaction ---- */

  const localX = (clientX) =>
    clientX -
    (btnRef.current ? btnRef.current.getBoundingClientRect().left : 0) +
    stRef.current.g.PAD

  const onPointerDown = (event) => {
    if (disabled || (event.pointerType === 'mouse' && event.button !== 0)) return
    const s = stRef.current
    const x = localX(event.clientX)
    const head = s.lead === 0 ? s.a : s.b
    s.drag = { id: event.pointerId, startX: x, grab: x - head.x, moved: false, x: head.x }
    s.suppressClick = false
    s.qT = s.g.r * 0.32
    if (!s.reduce) {
      s.sy.v -= 1.2
      const r = btnRef.current ? btnRef.current.getBoundingClientRect() : null
      if (r) s.rips.push({ x, y: event.clientY - r.top + s.g.PAD, age: 0, amp: 0.7 })
    }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      /* optional */
    }
    loop()
  }

  const onPointerMove = (event) => {
    const s = stRef.current
    const G = s.g
    const r = btnRef.current ? btnRef.current.getBoundingClientRect() : null
    if (event.pointerType === 'mouse' && r) {
      s.mouse.x = event.clientX - r.left + G.PAD
      s.mouse.y = event.clientY - r.top + G.PAD
      s.mouse.on = true
    }
    if (s.drag.id === event.pointerId) {
      const x = localX(event.clientX)
      if (!s.drag.moved && Math.abs(x - s.drag.startX) > 4) {
        s.drag.moved = true
        s.suppressClick = true
        s.lead = Math.abs(x - s.a.x) <= Math.abs(x - s.b.x) ? 0 : 1
        s.lagUntil = 0
        s.split = false
        s.moving = true
      }
      if (s.drag.moved) {
        s.drag.x = Math.max(G.xOff - G.r * 0.3, Math.min(G.xOn + G.r * 0.3, x - s.drag.grab))
        const t = (s.drag.x - G.xOff) / (G.xOn - G.xOff)
        /* Past the middle the neck lets go and the drop snaps across. */
        if (!s.on && t > 0.68) {
          s.split = false
          commit(true)
          s.rips.push({ x: G.xOn, y: G.cy, age: 0, amp: 0.9 })
        } else if (s.on && t < 0.32) {
          s.split = false
          commit(false)
          s.rips.push({ x: G.xOff, y: G.cy, age: 0, amp: 0.9 })
        }
      }
    }
    loop()
  }

  const endDrag = (event) => {
    const s = stRef.current
    if (s.drag.id !== event.pointerId) return
    s.drag.id = -1
    s.qT = 0
    s.moving = true
    loop()
    bump() // re-sync with a controlled value that may have refused the change
  }

  const onClick = () => {
    const s = stRef.current
    if (disabled) return
    if (s.suppressClick) {
      s.suppressClick = false
      return
    }
    commit(!s.on)
  }

  const onKeyDown = (event) => {
    if (disabled) return
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      commit(event.key === 'ArrowRight')
    }
  }

  return (
    <button
      ref={btnRef}
      id={id}
      type="button"
      role="switch"
      aria-checked={current}
      aria-label={label}
      title={title || label}
      disabled={disabled}
      className={cx(styles.toggle, className)}
      data-tone={tone}
      data-gl={glMode}
      data-state={current ? 'on' : 'off'}
      style={{
        '--lg-w': `${g.w}px`,
        '--lg-h': `${g.h}px`,
        '--lg-pad': `${g.pad}px`,
        width: g.w,
        height: g.h,
        ...style,
      }}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => {
        stRef.current.mouse.on = false
        loop()
      }}
    >
      <span className={styles.glass} aria-hidden="true" />
      <canvas className={styles.water} ref={canvasRef} aria-hidden="true" />
      <span className={styles.fill} ref={fillRef} aria-hidden="true" />
      <span className={styles.knob} ref={knobRef} aria-hidden="true" />
      {hasIcons && (
        <span className={styles.icon} ref={iconRef} aria-hidden="true">
          <span>{icons.off}</span>
          <span>{icons.on}</span>
        </span>
      )}
      {name && (
        <input
          type="checkbox"
          hidden
          readOnly
          tabIndex={-1}
          aria-hidden="true"
          name={name}
          value={value}
          checked={current}
        />
      )}
    </button>
  )
}

/* Handy for registries that import { Component }. */
export { LiquidToggle as Component }

export default LiquidToggle


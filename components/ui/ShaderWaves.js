'use client'

/* Animated wave background (21st.dev Shader Builder, "Waves").

   Ported to plain JavaScript with zero dependencies: one WebGL canvas that
   fills its parent, a film-grain pass, and a static CSS gradient underneath so
   the panel is never blank when WebGL is unavailable. The wave itself is the
   same fragment shader; only the four palette stops change with the theme, and
   the animation stops at a single frame when the visitor prefers reduced
   motion. */

import { useEffect, useRef } from 'react'
import styles from './ShaderWaves.module.css'

const VERT = `attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}`

const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 u_colors[8];
uniform vec4 u_scene;      // resolution.xy, time, colour count
uniform vec4 u_shape;      // scale, intensity, paramA, warp
uniform vec4 u_surface;    // detail, contrast, brightness, saturation
uniform vec4 u_finish;     // hue, vignette, blur, grain
uniform vec4 u_transform;  // seed, rotation, drift, OKLab toggle
uniform vec4 u_space;      // offset.xy, pointer.xy
uniform vec4 u_cursor;

#define u_resolution u_scene.xy
#define u_time u_scene.z
#define u_colorCount u_scene.w
#define u_scale u_shape.x
#define u_intensity u_shape.y
#define u_paramA u_shape.z
#define u_warp u_shape.w
#define u_detail u_surface.x
#define u_contrast u_surface.y
#define u_brightness u_surface.z
#define u_saturation u_surface.w
#define u_hue u_finish.x
#define u_vignette u_finish.y
#define u_blur u_finish.z
#define u_grain u_finish.w
#ifdef GL_FRAGMENT_PRECISION_HIGH
#define u_seed u_transform.x
#else
#define u_seed mod(u_transform.x, 31.0)
#endif
#define u_rotate u_transform.y
#define u_drift u_transform.z
#define u_oklab u_transform.w
#define u_offset u_space.xy
#define u_mouse u_space.zw

float hash21(vec2 p) {
#ifndef GL_FRAGMENT_PRECISION_HIGH
  p = mod(p, 31.0);
#endif
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float grainHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.0, 9.2);
    a *= 0.5;
  }
  return v;
}

vec3 palette(float x) {
  float n = max(u_colorCount - 1.0, 1.0);
  float f = clamp(x, 0.0, 1.0) * n;
  vec3 col = u_colors[0];
  for (int i = 0; i < 7; i++) {
    if (float(i) < n)
      col = mix(col, u_colors[i + 1],
        smoothstep(0.0, 1.0, clamp(f - float(i), 0.0, 1.0)));
  }
  return col;
}

vec3 hueRotate(vec3 col, float a) {
  const mat3 toYIQ = mat3(0.299, 0.596, 0.211,
                          0.587, -0.274, -0.523,
                          0.114, -0.322, 0.312);
  const mat3 toRGB = mat3(1.0, 1.0, 1.0,
                          0.956, -0.272, -1.106,
                          0.621, -0.647, 1.703);
  vec3 yiq = toYIQ * col;
  float ca = cos(a), sa = sin(a);
  yiq = vec3(yiq.x, yiq.y * ca - yiq.z * sa, yiq.y * sa + yiq.z * ca);
  return toRGB * yiq;
}

vec3 shade(vec2 uv, vec2 p, float t) {
  float y = uv.y
    + sin(uv.x * (3.0 + u_intensity * 9.0) + t * 0.8) * 0.08
    + (fbm(p * 2.0 + t * 0.1) - 0.5) * u_intensity * 0.6;
  return palette(y);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 screenUv = uv;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy)
    / min(u_resolution.x, u_resolution.y);

  uv = p * min(u_resolution.x, u_resolution.y) / u_resolution.xy + 0.5;
  p *= u_scale;
  if (abs(u_rotate) > 0.0001) {
    float cr = cos(u_rotate), sr = sin(u_rotate);
    p = mat2(cr, -sr, sr, cr) * p;
  }
  p += u_offset;
  if (u_drift > 0.0001)
    p += u_drift * vec2(sin(u_time * 0.31), cos(u_time * 0.23));
  if (u_warp > 0.0) {
    p += u_warp * (vec2(
      fbm(p * u_detail + u_seed),
      fbm(p * u_detail + vec2(5.2, 1.3))) - 0.5);
  }

  vec3 col;
  if (u_blur > 0.0) {
    float e = u_blur;
    float pe = e * u_scale;
    vec2 uvE = vec2(e) * min(u_resolution.x, u_resolution.y) / u_resolution.xy;
    col  = shade(uv, p, u_time) * 0.36;
    col += shade(uv + vec2(uvE.x, 0.0), p + vec2(pe, 0.0), u_time) * 0.16;
    col += shade(uv - vec2(uvE.x, 0.0), p - vec2(pe, 0.0), u_time) * 0.16;
    col += shade(uv + vec2(0.0, uvE.y), p + vec2(0.0, pe), u_time) * 0.16;
    col += shade(uv - vec2(0.0, uvE.y), p - vec2(0.0, pe), u_time) * 0.16;
  } else {
    col = shade(uv, p, u_time);
  }

  if (abs(u_contrast - 1.0) > 0.0001)
    col = (col - 0.5) * u_contrast + 0.5;
  if (abs(u_saturation - 1.0) > 0.0001) {
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(luma), col, u_saturation);
  }
  if (abs(u_hue) > 0.0001)
    col = hueRotate(col, u_hue);
  if (abs(u_brightness) > 0.0001)
    col += u_brightness;
  if (u_vignette > 0.0001) {
    float vd = length(screenUv - 0.5) * 1.41421356;
    col *= 1.0 - u_vignette * smoothstep(0.35, 1.0, vd);
  }
  if (u_grain > 0.0001)
    col += (grainHash(
      gl_FragCoord.xy + vec2(u_seed * 17.0, u_seed * 31.0)) - 0.5) * u_grain;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`

/* The wave recipe, with the four palette stops swapped per theme. Light mode
   keeps the same pale aqua the hero already used; dark mode is a deep navy so
   white copy stays legible on top of the brightest band. */
const RECIPE = {
  scale: 2.0,
  intensity: 0.54,
  paramA: 0.47,
  warp: 0.042,
  detail: 1.536,
  contrast: 1.158,
  brightness: 0,
  saturation: 1,
  hue: 0,
  vignette: 0.21,
  blur: 0.002,
  grain: 0.101,
  seed: 4012,
  rotate: 5.6549,
  offsetX: 0.11,
  offsetY: -0.19,
  drift: 0.116,
  timeScale: -0.727,
}

const PALETTES = {
  light: [
    '#F2FAFD',
    '#CDE9F3',
    '#B8E1EC',
    '#E9F6FA',
  ],
  dark: [
    '#05070F',
    '#14213F',
    '#2A548C',
    '#070C18',
  ],
}

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function uniformsFor(tone) {
  const colors = PALETTES[tone] || PALETTES.light
  const packed = [...colors.map(hexToRgb)]
  while (packed.length < 8) packed.push(hexToRgb('#ffffff'))
  return {
    colors: packed,
    colorCount: colors.length,
    ...RECIPE,
    // Light waves get a touch more grain/less contrast so they read as paper.
    grain: tone === 'dark' ? 0.055 : 0.04,
  }
}

/* Strict Mode mounts twice in development; the first cleanup must not kill the
   context the second mount is about to reuse. The release is deferred one tick
   and cancelled if the same canvas is re-initialised. */
const pendingReleases = new WeakMap()

export default function ShaderWaves({ tone = 'light', className = '', speed = 1 }) {
  const canvasRef = useRef(null)
  const toneRef = useRef(tone)
  const redrawRef = useRef(null)

  useEffect(() => {
    toneRef.current = tone
    if (redrawRef.current) redrawRef.current()
  }, [tone])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const queued = pendingReleases.get(canvas)
    if (queued !== undefined) window.clearTimeout(queued)
    pendingReleases.delete(canvas)
    let gl = null
    try {
      gl = canvas.getContext('webgl', { antialias: false, alpha: false })
    } catch {
      gl = null
    }
    if (!gl) return

    const compile = (type, src) => {
      const s = gl.createShader(type)
      if (!s) return null
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
    }

    const program = gl.createProgram()
    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    if (!program || !vs || !fs) return
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const uni = {
      colors: gl.getUniformLocation(program, 'u_colors'),
      scene: gl.getUniformLocation(program, 'u_scene'),
      shape: gl.getUniformLocation(program, 'u_shape'),
      surface: gl.getUniformLocation(program, 'u_surface'),
      finish: gl.getUniformLocation(program, 'u_finish'),
      transform: gl.getUniformLocation(program, 'u_transform'),
      space: gl.getUniformLocation(program, 'u_space'),
      cursor: gl.getUniformLocation(program, 'u_cursor'),
    }

    const base = uniformsFor(toneRef.current)
    let palTone = toneRef.current
    let colorCount = base.colorCount

    /* Palette swaps when the theme flips, without rebuilding the context. */
    const syncPalette = () => {
      if (toneRef.current === palTone) return
      const pal = uniformsFor(toneRef.current)
      gl.uniform3fv(uni.colors, new Float32Array(pal.colors.flat()))
      gl.uniform4f(uni.finish, pal.hue, pal.vignette, pal.blur, pal.grain)
      colorCount = pal.colorCount
      palTone = toneRef.current
    }

    gl.uniform3fv(uni.colors, new Float32Array(base.colors.flat()))
    gl.uniform4f(uni.shape, base.scale, base.intensity, base.paramA, base.warp)
    gl.uniform4f(uni.surface, base.detail, base.contrast, base.brightness, base.saturation)
    gl.uniform4f(uni.finish, base.hue, base.vignette, base.blur, base.grain)
    gl.uniform4f(uni.transform, base.seed, base.rotate, base.drift, 0)
    gl.uniform4f(uni.cursor, 0, 0, 0, 0)

    let raf = 0
    let lastNow = null
    let visible = document.visibilityState === 'visible'
    let inView = true
    let disposed = false
    let bounds = canvas.getBoundingClientRect()
    const start = performance.now()
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timeAnimated = !reduce && Math.abs(base.timeScale * speed) > 0.0001

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rawWidth = Math.max(1, Math.round(bounds.width * dpr))
      const rawHeight = Math.max(1, Math.round(bounds.height * dpr))
      /* Big hero panels on retina screens get expensive; scale the drawing
         buffer down so the shader stays smooth on laptops. */
      const pixelScale = Math.min(1, Math.sqrt(850_000 / Math.max(1, rawWidth * rawHeight)))
      const width = Math.max(1, Math.round(rawWidth * pixelScale))
      const height = Math.max(1, Math.round(rawHeight * pixelScale))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
        return true
      }
      return false
    }

    function requestRender() {
      if (!disposed && visible && inView && raf === 0) raf = requestAnimationFrame(render)
    }

    function render(now) {
      raf = 0
      if (disposed || !visible || !inView) return
      lastNow = now
      resizeCanvas()
      syncPalette()
      const width = canvas.width
      const height = canvas.height
      gl.uniform4f(
        uni.scene,
        width,
        height,
        ((now - start) / 1000) * base.timeScale * speed,
        colorCount
      )
      gl.uniform4f(uni.space, base.offsetX, base.offsetY, 0, 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (timeAnimated) requestRender()
      else lastNow = null
    }

    const updateLayout = () => {
      bounds = canvas.getBoundingClientRect()
      resizeCanvas()
      requestRender()
    }

    /* A palette swap after mount re-draws one frame even when the animation is
       frozen (reduced motion). */
    redrawRef.current = requestRender

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateLayout) : null
    if (ro) ro.observe(canvas)
    window.addEventListener('resize', updateLayout)

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => {
            inView = entry ? entry.isIntersecting : true
            if (inView) requestRender()
            else if (raf !== 0) {
              cancelAnimationFrame(raf)
              raf = 0
              lastNow = null
            }
          })
        : null
    if (io) io.observe(canvas)

    const onVisibility = () => {
      visible = document.visibilityState === 'visible'
      if (visible) requestRender()
      else if (raf !== 0) {
        cancelAnimationFrame(raf)
        raf = 0
        lastNow = null
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    updateLayout()

    return () => {
      disposed = true
      redrawRef.current = null
      cancelAnimationFrame(raf)
      if (ro) ro.disconnect()
      if (io) io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', updateLayout)
      gl.deleteBuffer(buf)
      gl.deleteProgram(program)
      /* Browsers cap live WebGL contexts; hand this one back once we are sure
         the canvas is not being re-mounted. */
      const timer = window.setTimeout(() => {
        if (pendingReleases.get(canvas) !== timer) return
        pendingReleases.delete(canvas)
        try {
          const ext = gl.getExtension('WEBGL_lose_context')
          if (ext) ext.loseContext()
        } catch {
          /* optional */
        }
        canvas.width = 1
        canvas.height = 1
      }, 0)
      pendingReleases.set(canvas, timer)
    }
  }, [speed])

  return (
    <div className={`${styles.wrap} ${className}`} data-tone={tone} aria-hidden="true">
      <span className={styles.fallback} />
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  )
}

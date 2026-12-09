'use client'

import { useSyncExternalStore } from 'react'
import { useTheme } from './ThemeProvider'
import LiquidToggle, { NimbusToggleIcons } from './LiquidGlassToggle'

/* The marketing nav runs out of room before the switch does, so the same water
   drop is drawn a size smaller on phones. Media queries cannot reach a canvas
   sized from JavaScript, so the breakpoint lives here. */
const NARROW = '(max-width: 440px)'

function subscribeNarrow(onChange) {
  const mq = window.matchMedia(NARROW)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

const getNarrow = () => window.matchMedia(NARROW).matches
const getNarrowOnServer = () => false

/* The light/dark switch that sits on every surface.

   It is the liquid-glass toggle: a drop of water that snaps across the track.
   The host still supplies --tt-ring next to where it renders the switch, so the
   focus ring matches the nav or the sign-in screen. `tone` follows the scheme,
   because the same glass has to look right on cream and on near-black. */
export default function ThemeToggle({ fallbackScheme = 'light', className = '', size = 34 }) {
  const { scheme, toggleScheme } = useTheme()
  const narrow = useSyncExternalStore(subscribeNarrow, getNarrow, getNarrowOnServer)
  const active = scheme || fallbackScheme
  const dark = active === 'dark'
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <LiquidToggle
      checked={dark}
      onCheckedChange={() => toggleScheme(fallbackScheme)}
      tone={dark ? 'dark' : 'light'}
      size={narrow ? 27 : size}
      label={label}
      icons={{ off: NimbusToggleIcons.sun, on: NimbusToggleIcons.moon }}
      className={className}
    />
  )
}

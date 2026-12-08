'use client'

import { useTheme } from './ThemeProvider'
import styles from './ThemeToggle.module.css'

function Sun() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4.1" />
      <path d="M12 2.6v2.3M12 19.1v2.3M2.6 12h2.3M19.1 12h2.3M5.1 5.1l1.6 1.6M17.3 17.3l1.6 1.6M18.9 5.1l-1.6 1.6M6.7 17.3l-1.6 1.6" />
    </svg>
  )
}

function Moon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7Z" />
    </svg>
  )
}

/* The sun/moon button that sits on every surface.

   Colours come from the host, because the same button has to work on the pale
   marketing nav, the near-black sign-in screen and six dashboard palettes.
   Each host sets --tt-bg, --tt-line and --tt-ink next to where it renders it. */
export default function ThemeToggle({ fallbackScheme = 'light', className = '' }) {
  const { scheme, toggleScheme } = useTheme()
  const active = scheme || fallbackScheme
  const dark = active === 'dark'
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <button
      type="button"
      className={[styles.toggle, className].filter(Boolean).join(' ')}
      onClick={() => toggleScheme(fallbackScheme)}
      aria-label={label}
      aria-pressed={dark}
      title={label}
    >
      <span className={styles.icon} data-icon={dark ? 'moon' : 'sun'}>
        {dark ? <Moon /> : <Sun />}
      </span>
    </button>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import { THEMES } from '../../lib/theme'
import { useTheme } from './ThemeProvider'
import styles from './ThemePicker.module.css'

function Sun() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4.1" />
      <path d="M12 2.6v2.3M12 19.1v2.3M2.6 12h2.3M19.1 12h2.3M5.1 5.1l1.6 1.6M17.3 17.3l1.6 1.6M18.9 5.1l-1.6 1.6M6.7 17.3l-1.6 1.6" />
    </svg>
  )
}

function Moon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7Z" />
    </svg>
  )
}

function Check() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  )
}

function Chevron() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

/* Dashboard-only palette picker.

   The marketing site and the sign-in screens just flip light/dark, but the
   dashboard offers every palette in lib/theme.js. Colours come from the
   dashboard tokens, so the trigger and menu re-skin with the active palette. */
export default function ThemePicker() {
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const dark = theme ? theme.scheme === 'dark' : false

  useEffect(() => {
    if (!open) return
    function onDown(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false)
    }
    function onKey(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        const trigger = wrapRef.current && wrapRef.current.querySelector('button')
        if (trigger) trigger.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Choose a dashboard theme"
      >
        <span className={styles.glyph}>{dark ? <Moon /> : <Sun />}</span>
        <span className={styles.copy}>
          <span className={styles.cap}>Theme</span>
          <span className={styles.name}>{theme ? theme.label : 'Default'}</span>
        </span>
        <span className={styles.chev}>
          <Chevron />
        </span>
      </button>

      {open && (
        <div className={styles.panel} role="menu" aria-label="Dashboard theme">
          <p className={styles.panelTitle}>Dashboard theme</p>
          {THEMES.map((option) => {
            const on = theme ? theme.id === option.id : false
            return (
              <button
                key={option.id}
                type="button"
                role="menuitemradio"
                aria-checked={on}
                className={styles.option + (on ? ' ' + styles.isOn : '')}
                onClick={() => {
                  setTheme(option.id)
                  setOpen(false)
                }}
              >
                <span
                  className={styles.swatch}
                  style={{ background: option.swatch[1], borderColor: option.swatch[0] }}
                >
                  <i style={{ background: option.swatch[2] }} />
                </span>
                <span className={styles.optText}>
                  <b>{option.label}</b>
                  <span>{option.note}</span>
                </span>
                <span className={styles.tick}>{on ? <Check /> : null}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

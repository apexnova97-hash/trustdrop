'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react'
import {
  DEFAULT_FOR_SCHEME,
  THEME_KEY,
  paletteForScheme,
  paintTheme,
  readStoredTheme,
  rememberTheme,
  themeById,
} from '../../lib/theme'

/* The chosen palette lives in localStorage, which makes it an external store we
   can subscribe to. Reading it that way keeps this component free of a mount
   effect, avoids a hydration mismatch, and syncs across tabs for free. */
const listeners = new Set()
/* Used when storage is blocked (private windows), so the switch still works for
   the rest of the visit. */
let memoryTheme = ''

function emit() {
  for (const listener of listeners) listener()
}

function subscribe(onChange) {
  listeners.add(onChange)
  const onStorage = (event) => {
    if (!event.key || event.key === THEME_KEY) onChange()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onStorage)
  }
}

function getSnapshot() {
  const stored = readStoredTheme()
  return stored ? stored.id : memoryTheme
}

/* The server has no localStorage, and the palette is repainted by the inline
   boot script before hydration, so nothing needs to render differently here. */
function getServerSnapshot() {
  return ''
}

const ThemeContext = createContext({
  theme: null,
  scheme: null,
  setTheme: () => {},
  toggleScheme: () => {},
})

export function useTheme() {
  return useContext(ThemeContext)
}

export default function ThemeProvider({ children }) {
  const themeId = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  /* Repaint whenever the stored id changes, including changes made in another
     tab. Pages never wait for React for their first paint: app/layout.js runs
     the same logic inline before the document renders. */
  useEffect(() => {
    const next = themeById(themeId)
    if (next) paintTheme(next)
  }, [themeId])

  const setTheme = useCallback((id) => {
    const next = themeById(id)
    if (!next) return
    memoryTheme = next.id
    paintTheme(next)
    rememberTheme(next)
    emit()
  }, [])

  /* `fallback` is the scheme this surface uses when nobody has chosen yet, so
     the first click always flips to the opposite side instead of guessing. */
  const toggleScheme = useCallback(
    (fallback = 'light') => {
      const current = themeById(themeId)
      const scheme = current ? current.scheme : fallback
      const nextScheme = scheme === 'dark' ? 'light' : 'dark'
      setTheme(paletteForScheme(nextScheme) || DEFAULT_FOR_SCHEME[nextScheme])
    },
    [themeId, setTheme]
  )

  const value = useMemo(() => {
    const active = themeById(themeId)
    return {
      theme: active,
      scheme: active ? active.scheme : null,
      setTheme,
      toggleScheme,
    }
  }, [themeId, setTheme, toggleScheme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

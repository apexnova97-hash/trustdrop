/* One place to describe every theme the product offers.

   A "scheme" is what the marketing site and the sign-in screens use: light or
   dark. The dashboard paints itself from a richer palette, and each palette
   still publishes a scheme so the rest of the app knows which side it is on.

   The choice lives in localStorage and is mirrored onto <html> as data-theme
   (which palette) and data-scheme (light or dark). Nothing is applied until
   somebody picks a theme, so each surface keeps the look it shipped with. */

export const THEME_KEY = 'td_theme'
export const THEME_LAST_KEY = 'td_theme_last'

export const THEMES = [
  {
    id: 'paper',
    label: 'Paper',
    scheme: 'light',
    note: 'Soft blue-white',
    swatch: ['#f8f9fa', '#ffffff', '#e8894a'],
  },
  {
    id: 'sand',
    label: 'Sand',
    scheme: 'light',
    note: 'Warm cream',
    swatch: ['#faf6ee', '#fffdf7', '#c0763a'],
  },
  {
    id: 'forest',
    label: 'Forest',
    scheme: 'light',
    note: 'Moss and mint',
    swatch: ['#f3f7f1', '#ffffff', '#4b7a52'],
  },
  {
    id: 'midnight',
    label: 'Midnight',
    scheme: 'dark',
    note: 'Deep blue-black',
    swatch: ['#0b1220', '#141d2f', '#7fb2ff'],
  },
  {
    id: 'slate',
    label: 'Slate',
    scheme: 'dark',
    note: 'Neutral graphite',
    swatch: ['#14161a', '#1e2229', '#c9a06a'],
  },
  {
    id: 'plum',
    label: 'Plum',
    scheme: 'dark',
    note: 'Violet nights',
    swatch: ['#120d1d', '#1d152e', '#b7a4ff'],
  },
]

export const DEFAULT_FOR_SCHEME = { light: 'paper', dark: 'midnight' }

export function themeById(id) {
  return THEMES.find((theme) => theme.id === id) || null
}

export function readStoredTheme() {
  if (typeof window === 'undefined') return null
  try {
    return themeById(window.localStorage.getItem(THEME_KEY))
  } catch {
    return null
  }
}

/* Mirrors the palette onto <html> so CSS can hang off it. */
export function paintTheme(theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (!theme) {
    root.removeAttribute('data-theme')
    root.removeAttribute('data-scheme')
    root.style.colorScheme = ''
    return
  }
  root.setAttribute('data-theme', theme.id)
  root.setAttribute('data-scheme', theme.scheme)
  // Tells the browser to darken scrollbars and native form chrome.
  root.style.colorScheme = theme.scheme
}

export function rememberTheme(theme) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(THEME_KEY, theme.id)
    const last = JSON.parse(window.localStorage.getItem(THEME_LAST_KEY) || '{}')
    window.localStorage.setItem(
      THEME_LAST_KEY,
      JSON.stringify({ ...last, [theme.scheme]: theme.id })
    )
  } catch {
    /* Private mode with storage disabled: the theme still applies for now. */
  }
}

/* The palette the toggle should land on when switching to a scheme. Keeping
   the last pick per scheme means choosing Plum in the dashboard survives a
   round trip through light mode. */
export function paletteForScheme(scheme) {
  const fallback = DEFAULT_FOR_SCHEME[scheme] || 'paper'
  if (typeof window === 'undefined') return fallback
  try {
    const last = JSON.parse(window.localStorage.getItem(THEME_LAST_KEY) || '{}')
    return themeById(last[scheme]) ? last[scheme] : fallback
  } catch {
    return fallback
  }
}

/* Runs before the first paint (see app/layout.js) so there is no flash of the
   wrong palette. Kept tiny and free of template literals that could break when
   stringified into the page. */
export const THEME_BOOT_SCRIPT = [
  '(function(){try{',
  'var table=' + JSON.stringify(THEMES.map((t) => ({ id: t.id, scheme: t.scheme }))) + ';',
  'var id=window.localStorage.getItem("' + THEME_KEY + '");',
  'var hit=null;',
  'for(var i=0;i<table.length;i++){if(table[i].id===id){hit=table[i]}}',
  'if(!hit)return;',
  'var r=document.documentElement;',
  'r.setAttribute("data-theme",hit.id);',
  'r.setAttribute("data-scheme",hit.scheme);',
  'r.style.colorScheme=hit.scheme;',
  '}catch(e){}})();',
].join('')

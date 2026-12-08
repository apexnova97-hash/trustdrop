'use client'

import Link from 'next/link'
import ThemeToggle from './ThemeToggle'
import styles from './AuthShell.module.css'

/* The right-hand panel note. Deliberately a plain product statement rather than
   a made-up customer quote: the panel is decoration, and invented reviews on a
   sign-in page are a good way to lose trust before anyone has signed up. */
const DEFAULT_NOTE =
  'The reviews your customers already wrote, side by side on your site. One iframe, no build step.'

function BrandMark({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="td-auth-mark" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#9B7BFF" />
          <stop offset="1" stopColor="#5A34D6" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#td-auth-mark)" />
      <path
        d="M20 9.9 22.7 16.8 30.1 17.2 24.4 22 26.3 29.1 20 25.2 13.7 29.1 15.6 22 9.9 17.2 17.3 16.8Z"
        fill="#F7F3EA"
      />
    </svg>
  )
}

export function LockIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="10.5" width="16" height="10.5" rx="2.6" />
      <path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9" />
      <circle cx="12" cy="15.8" r="1.15" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function MailIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2.6" />
      <path d="M4 7.2l7.1 5.1a1.6 1.6 0 0 0 1.8 0L20 7.2" />
    </svg>
  )
}

export function StoreIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5V19a1.6 1.6 0 0 0 1.6 1.6h12.8A1.6 1.6 0 0 0 20 19V9.5" />
      <path d="M3 9.5h18l-1.6-4.2a1.6 1.6 0 0 0-1.5-1H6.1a1.6 1.6 0 0 0-1.5 1L3 9.5z" />
      <path d="M9.6 20.6v-5.4h4.8v5.4" />
    </svg>
  )
}

export function EyeIcon({ off = false, size = 18 }) {
  return off ? (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.9 17.9A10 10 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18.6 18.6 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2" />
      <path d="M2 2l20 20" />
    </svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function GoogleIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.6.28-3.14.76-4.59l-7.97-6.19A23.94 23.94 0 0 0 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.9l-7.97 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

export function AlertIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.6v5.2" />
      <circle cx="12" cy="16.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function ArrowIcon({ size = 15, dir = 'right' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={dir === 'left' ? { transform: 'rotate(180deg)' } : undefined}
    >
      <path d="M4.5 12h14M13 6.5l5.5 5.5L13 17.5" />
    </svg>
  )
}

export default function AuthShell({ children, note = DEFAULT_NOTE }) {
  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.formCol}>
          <div className={styles.topBar}>
            <Link href="/" className={styles.brandTop} aria-label="TrustDrop home">
              <BrandMark size={24} />
              TrustDrop
            </Link>
            <ThemeToggle fallbackScheme="dark" />
          </div>

          <div className={styles.stack}>{children}</div>
        </div>

        <section className={styles.heroPane} aria-hidden="true">
          <div className={styles.heroInner}>
            <div className={styles.quoteCard}>
              <span className={styles.quoteMark}>
                <BrandMark size={22} />
              </span>
              <div className={styles.quoteBody}>
                <p className={styles.quoteName}>TrustDrop</p>
                <p className={styles.quoteHandle}>Embedded review wall</p>
                <p className={styles.quoteText}>{note}</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

export { styles as authStyles }

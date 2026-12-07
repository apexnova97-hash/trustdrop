'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import AuthShell, {
  ArrowIcon,
  AlertIcon,
  EyeIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
  StoreIcon,
  authStyles as s,
} from './AuthShell'

/* ---------- Google OAuth ---------- */

const GOOGLE_UNAVAILABLE =
  'Google sign-in is not switched on for this workspace yet. Use your email below, or enable the Google provider in Supabase.'

function oauthMessage(raw) {
  const text = String(raw || '').toLowerCase()
  if (!raw) return 'Google sign-in did not complete. Please try again.'
  if (text.includes('provider is not enabled') || text.includes('unsupported provider')) {
    return GOOGLE_UNAVAILABLE
  }
  if (text.includes('access_denied')) {
    return 'Google sign-in was cancelled. Try again, or use your email below.'
  }
  if (text.includes('already') && text.includes('registered')) {
    return 'That Google account is already linked to a TrustDrop account. Log in with Google instead.'
  }
  return raw
}

/* Google sends the browser back to /auth/callback, which picks up the session
   and forwards to the dashboard. Failures are explained there, so the forms
   only need to handle a request that could not start at all. */
const OAUTH_REDIRECT_PATH = '/auth/callback'

/* signInWithOAuth resolves as soon as it hands the URL to the browser, not when
   the browser leaves. If something swallows the redirect (an extension, a
   sandboxed frame, a proxy that silently drops it) the promise still resolves
   "successfully" and the button would spin forever. */
const OAUTH_NAVIGATION_GRACE_MS = 15000

const OAUTH_STALLED =
  'Still connecting to Google. If nothing opened, your network or an extension may be blocking it — try again.'

async function startGoogleAuth() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}${OAUTH_REDIRECT_PATH}`,
    },
  })
  if (error) return oauthMessage(error.message)
  return new Promise((resolve) => {
    setTimeout(() => resolve(OAUTH_STALLED), OAUTH_NAVIGATION_GRACE_MS)
  })
}

function GoogleBlock({ label, hint, loading, onClick }) {
  return (
    <>
      <button type="button" className={s.googleBtn} onClick={onClick} disabled={loading}>
        {loading ? (
          <>
            <span className={s.spinner} />
            Connecting to Google…
          </>
        ) : (
          <>
            <GoogleIcon />
            {label}
          </>
        )}
      </button>
      {hint ? <p className={s.googleHint}>{hint}</p> : null}
      <div className={s.orRow} aria-hidden="true">
        or
      </div>
    </>
  )
}


const HERO = {
  login: {
    eyebrow: 'Welcome back',
    heroEyebrow: 'Loved by 2,400+ businesses',
    heroTitle: 'Your reviews kept arriving while you were away.',
    heroSub: 'Log in to read new notes, approve the good ones, and drop them onto your site.',
    proofTitle: 'Owners collect 3x more reviews',
    proofSub: 'TrustDrop · 2,400+ businesses',
  },
  signup: {
    eyebrow: 'Free for 14 days',
    heroEyebrow: 'Set up in about a minute',
    heroTitle: 'Turn a quiet inbox into a wall of love.',
    heroSub: 'No setup call, no credit card. Send your first request before the tab finishes loading.',
    proofTitle: 'Reviews tripled in month one',
    proofSub: 'Sarah K. · Bloom & Co.',
  },
  done: {
    eyebrow: 'Almost there',
    heroEyebrow: 'One click to go',
    heroTitle: 'Your review wall is already waiting.',
    heroSub: 'Confirm your email and every new review lands in your dashboard automatically.',
    proofTitle: 'Reviews tripled in month one',
    proofSub: 'Sarah K. · Bloom & Co.',
  },
}

export function LoginPanel() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [resetting, setResetting] = useState(false)

  async function handleGoogle() {
    setError('')
    setNotice('')
    setGoogleLoading(true)
    const message = await startGoogleAuth()
    // On success the browser is already navigating to Google.
    if (message) {
      setError(message)
      setGoogleLoading(false)
    }
  }

  async function handleLogin() {
    setLoading(true)
    setError('')
    const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (loginError) { setError(loginError.message); setLoading(false); return }
    window.location.href = '/dashboard'
  }

  async function handleReset() {
    setError('')
    setNotice('')
    if (!email.trim()) {
      setError('Add your email above first, then choose “Forgot password?”.')
      return
    }
    setResetting(true)
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setResetting(false)
    if (resetError) {
      setError(resetError.message)
      return
    }
    setNotice(`Reset link sent to ${email.trim()}.`)
  }

  return (
    <>
      <h1 className={s.title}>Welcome back</h1>
      <p className={s.sub}>Log in to your TrustDrop account and pick up where you left off.</p>

      {error && (
        <div className={s.error} role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className={s.notice} role="status">
          <MailIcon />
          <span>{notice}</span>
        </div>
      )}

      <GoogleBlock
        label="Continue with Google"
        loading={googleLoading}
        onClick={handleGoogle}
      />

      <div className={s.field}>
        <label className={s.fieldLabel} htmlFor="login-email">Email</label>
        <div className={s.control}>
          <span className={s.icon}><MailIcon /></span>
          <input
            id="login-email"
            type="email"
            className={s.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@yourbusiness.com"
            autoComplete="email"
            autoFocus
          />
        </div>
      </div>

      <div className={s.field}>
        <div className={s.labelRow}>
          <label className={s.fieldLabel} htmlFor="login-password">Password</label>
          <button type="button" className={s.textBtn} onClick={handleReset} disabled={resetting}>
            {resetting ? 'Sending…' : 'Forgot password?'}
          </button>
        </div>
        <div className={s.control}>
          <span className={s.icon}><LockIcon /></span>
          <input
            id="login-password"
            type={showPass ? 'text' : 'password'}
            className={s.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            autoComplete="current-password"
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
          />
          <button
            type="button"
            className={s.eye}
            onClick={() => setShowPass((v) => !v)}
            aria-label={showPass ? 'Hide password' : 'Show password'}
            aria-pressed={showPass}
          >
            <EyeIcon off={showPass} />
          </button>
        </div>
      </div>

      <button className={s.btn} onClick={handleLogin} disabled={!email || !password || loading}>
        {loading ? (<><span className={s.spinner} />Logging in…</>) : (<>Log in<ArrowIcon /></>)}
      </button>

      <p className={s.switch}>
        New to TrustDrop?{' '}
        <a href="/signup" className={s.link}>Create a free account</a>
      </p>
    </>
  )
}

export function SignupPanel({ onConfirmed }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleGoogle() {
    setError('')
    setGoogleLoading(true)
    const message = await startGoogleAuth()
    if (message) {
      setError(message)
      setGoogleLoading(false)
    }
  }

  async function handleSignup() {
    setLoading(true)
    setError('')

    // The database trigger creates the businesses row automatically.
    // This works even when email confirmation means there is no session yet.
    const { data, error: signupError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          business_name: businessName.trim()
        }
      }
    })

    if (signupError) {
      setError(signupError.message)
      setLoading(false)
      return
    }

    if (!data.user) {
      setError('Account could not be created. Please try again.')
      setLoading(false)
      return
    }

    if (data.session) {
      window.location.href = '/dashboard'
      return
    }

    setLoading(false)
    onConfirmed(email.trim())
  }

  return (
    <>
      <h1 className={s.title}>Create your account</h1>
      <p className={s.sub}>Start collecting reviews in minutes. Free for 14 days, cancel anytime.</p>

      {error && (
        <div className={s.error} role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      )}

      <GoogleBlock
        label="Sign up with Google"
        hint="With Google we use your profile name for your workspace — you can rename it later."
        loading={googleLoading}
        onClick={handleGoogle}
      />

      <div className={s.field}>
        <label className={s.fieldLabel} htmlFor="signup-business">Business name</label>
        <div className={s.control}>
          <span className={s.icon}><StoreIcon /></span>
          <input
            id="signup-business"
            type="text"
            className={s.input}
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Bloom & Co."
            autoComplete="organization"
          />
        </div>
      </div>

      <div className={s.field}>
        <label className={s.fieldLabel} htmlFor="signup-email">Email</label>
        <div className={s.control}>
          <span className={s.icon}><MailIcon /></span>
          <input
            id="signup-email"
            type="email"
            className={s.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@yourbusiness.com"
            autoComplete="email"
          />
        </div>
      </div>

      <div className={s.field}>
        <label className={s.fieldLabel} htmlFor="signup-password">Password</label>
        <div className={s.control}>
          <span className={s.icon}><LockIcon /></span>
          <input
            id="signup-password"
            type={showPass ? 'text' : 'password'}
            className={s.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            autoComplete="new-password"
            onKeyDown={(e) => e.key === 'Enter' && handleSignup()}
          />
          <button
            type="button"
            className={s.eye}
            onClick={() => setShowPass((v) => !v)}
            aria-label={showPass ? 'Hide password' : 'Show password'}
            aria-pressed={showPass}
          >
            <EyeIcon off={showPass} />
          </button>
        </div>
      </div>

      <button
        className={s.btn}
        onClick={handleSignup}
        disabled={!email || !password || !businessName || loading}
      >
        {loading ? (<><span className={s.spinner} />Creating account…</>) : (<>Create free account<ArrowIcon /></>)}
      </button>

      <p className={s.switch}>
        Already have an account?{' '}
        <a href="/login" className={s.link}>Log in</a>
      </p>
    </>
  )
}

export default function AuthScreen({ mode = 'login', redirectIfSignedIn = false }) {
  const [confirmedTo, setConfirmedTo] = useState('')

  useEffect(() => {
    if (!redirectIfSignedIn) return
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) window.location.href = '/dashboard'
    })
  }, [redirectIfSignedIn])

  if (confirmedTo) {
    return (
      <AuthShell {...HERO.done}>
        <div className={s.doneBody}>
          <span className={s.doneIcon}><MailIcon size={24} /></span>
          <h1 className={s.title}>Check your email</h1>
          <p className={s.sub} style={{ marginBottom: 10 }}>
            We sent a confirmation link to
          </p>
          <span className={s.mailPill}>{confirmedTo}</span>
          <p className={s.sub} style={{ marginBottom: 8 }}>
            Click the link to activate your account, then log in. Nothing else to set up — your
            business profile is already created.
          </p>
          <a className={s.btn} href="/login">
            Go to log in
            <ArrowIcon />
          </a>
        </div>
      </AuthShell>
    )
  }

  const hero = HERO[mode] || HERO.login

  return (
    <AuthShell {...hero}>
      {mode === 'signup' ? <SignupPanel onConfirmed={setConfirmedTo} /> : <LoginPanel />}
    </AuthShell>
  )
}

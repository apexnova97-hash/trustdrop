'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import AuthShell, {
  AlertIcon,
  ArrowIcon,
  EyeIcon,
  GoogleIcon,
  MailIcon,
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

/* "Keep me signed in" is backed by two cookies, because Supabase always writes
   its session to localStorage and cannot be told to forget it on exit:
     td_ephemeral — persistent flag: this person chose not to be remembered
     td_live      — session cookie: cleared by the browser when it closes
   SessionGuard signs the user out when the flag survives but the session cookie
   does not. The flag is dropped as soon as someone ticks the box again. */
function rememberChoice(keep) {
  if (typeof document === 'undefined') return
  if (keep) {
    document.cookie = 'td_ephemeral=; path=/; max-age=0; SameSite=Lax'
    document.cookie = 'td_live=; path=/; max-age=0; SameSite=Lax'
    return
  }
  document.cookie = 'td_ephemeral=1; path=/; max-age=31536000; SameSite=Lax'
  document.cookie = 'td_live=1; path=/; SameSite=Lax'
}

/* ---------- Shared bits ---------- */

function GoogleBlock({ label, hint, loading, onClick }) {
  return (
    <div className={s.rise} style={{ animationDelay: '0.5s' }}>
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
    </div>
  )
}

function Divider() {
  return (
    <div className={s.orRow}>
      <span>Or continue with</span>
    </div>
  )
}

const LOGIN_NOTE =
  'Approved reviews stay in one place, and the embed keeps itself up to date. Paste it once.'
const SIGNUP_NOTE =
  'One link to ask for a review, one dashboard to approve it, one iframe to publish it.'
const DONE_NOTE =
  'Your workspace already exists. Confirm your email and every new review lands there on its own.'

export function LoginPanel() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [resetting, setResetting] = useState(false)

  async function handleGoogle() {
    setError('')
    setNotice('')
    setGoogleLoading(true)
    rememberChoice(remember)
    const message = await startGoogleAuth()
    // On success the browser is already navigating to Google.
    if (message) {
      setError(message)
      setGoogleLoading(false)
    }
  }

  async function handleLogin(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (loginError) {
      setError(loginError.message)
      setLoading(false)
      return
    }
    rememberChoice(remember)
    window.location.href = '/dashboard'
  }

  async function handleReset() {
    setError('')
    setNotice('')
    if (!email.trim()) {
      setError('Add your email above first, then choose “Reset password”.')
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
      <h1 className={`${s.title} ${s.rise}`}>Welcome</h1>
      <p className={`${s.sub} ${s.rise}`} style={{ animationDelay: '0.08s' }}>
        Sign in to your workspace and pick up where you left off.
      </p>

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

      <form onSubmit={handleLogin} noValidate>
        <div className={`${s.field} ${s.rise}`} style={{ animationDelay: '0.16s' }}>
          <label className={s.fieldLabel} htmlFor="login-email">Email address</label>
          <div className={s.control}>
            <input
              id="login-email"
              type="email"
              className={s.input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className={`${s.field} ${s.rise}`} style={{ animationDelay: '0.24s' }}>
          <label className={s.fieldLabel} htmlFor="login-password">Password</label>
          <div className={s.control}>
            <input
              id="login-password"
              type={showPass ? 'text' : 'password'}
              className={s.input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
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

        <div className={`${s.row} ${s.rise}`} style={{ animationDelay: '0.32s' }}>
          <label className={s.remember}>
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span className={s.box} aria-hidden="true" />
            Keep me signed in
          </label>
          <button type="button" className={s.textBtn} onClick={handleReset} disabled={resetting}>
            {resetting ? 'Sending…' : 'Reset password'}
          </button>
        </div>

        <button
          type="submit"
          className={`${s.btn} ${s.rise}`}
          style={{ animationDelay: '0.4s' }}
          disabled={!email || !password || loading}
        >
          {loading ? (<><span className={s.spinner} />Signing in…</>) : 'Sign In'}
        </button>
      </form>

      <Divider />

      <GoogleBlock
        label="Continue with Google"
        loading={googleLoading}
        onClick={handleGoogle}
      />

      <p className={`${s.switch} ${s.rise}`} style={{ animationDelay: '0.58s' }}>
        New to TrustDrop?{' '}
        <a href="/signup" className={s.link}>Create Account</a>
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
    rememberChoice(true)
    const message = await startGoogleAuth()
    if (message) {
      setError(message)
      setGoogleLoading(false)
    }
  }

  async function handleSignup(event) {
    event.preventDefault()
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
      rememberChoice(true)
      window.location.href = '/dashboard'
      return
    }

    setLoading(false)
    onConfirmed(email.trim())
  }

  return (
    <>
      <h1 className={`${s.title} ${s.rise}`}>Create your account</h1>
      <p className={`${s.sub} ${s.rise}`} style={{ animationDelay: '0.08s' }}>
        One link to collect reviews, one place to approve them.
      </p>

      {error && (
        <div className={s.error} role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSignup} noValidate>
        <div className={`${s.field} ${s.rise}`} style={{ animationDelay: '0.16s' }}>
          <label className={s.fieldLabel} htmlFor="signup-business">Business name</label>
          <div className={s.control}>
            <input
              id="signup-business"
              type="text"
              className={s.input}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Bloom & Co."
              autoComplete="organization"
              required
            />
          </div>
        </div>

        <div className={`${s.field} ${s.rise}`} style={{ animationDelay: '0.22s' }}>
          <label className={s.fieldLabel} htmlFor="signup-email">Email address</label>
          <div className={s.control}>
            <input
              id="signup-email"
              type="email"
              className={s.input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className={`${s.field} ${s.rise}`} style={{ animationDelay: '0.28s' }}>
          <label className={s.fieldLabel} htmlFor="signup-password">Password</label>
          <div className={s.control}>
            <input
              id="signup-password"
              type={showPass ? 'text' : 'password'}
              className={s.input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete="new-password"
              minLength={6}
              required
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
          type="submit"
          className={`${s.btn} ${s.rise}`}
          style={{ animationDelay: '0.36s' }}
          disabled={!email || !password || !businessName || loading}
        >
          {loading ? (<><span className={s.spinner} />Creating account…</>) : 'Create Account'}
        </button>
      </form>

      <Divider />

      <GoogleBlock
        label="Sign up with Google"
        hint="With Google we use your profile name for your workspace — you can rename it later."
        loading={googleLoading}
        onClick={handleGoogle}
      />

      <p className={`${s.switch} ${s.rise}`} style={{ animationDelay: '0.58s' }}>
        Already have an account?{' '}
        <a href="/login" className={s.link}>Sign In</a>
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
      <AuthShell note={DONE_NOTE}>
        <div className={s.doneBody}>
          <span className={`${s.doneIcon} ${s.rise}`}>
            <MailIcon size={24} />
          </span>
          <h1 className={`${s.title} ${s.rise}`} style={{ animationDelay: '0.08s' }}>
            Check your email
          </h1>
          <p className={`${s.sub} ${s.rise}`} style={{ animationDelay: '0.14s', marginBottom: 10 }}>
            We sent a confirmation link to
          </p>
          <span className={`${s.mailPill} ${s.rise}`} style={{ animationDelay: '0.18s' }}>
            {confirmedTo}
          </span>
          <p className={`${s.sub} ${s.rise}`} style={{ animationDelay: '0.22s', marginBottom: 18 }}>
            Click the link to activate your account, then sign in. Nothing else to set up — your
            business profile is already created.
          </p>
          <a className={`${s.btn} ${s.rise}`} style={{ animationDelay: '0.28s' }} href="/login">
            Go to sign in
            <ArrowIcon />
          </a>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell note={mode === 'signup' ? SIGNUP_NOTE : LOGIN_NOTE}>
      {mode === 'signup' ? <SignupPanel onConfirmed={setConfirmedTo} /> : <LoginPanel />}
    </AuthShell>
  )
}

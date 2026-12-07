'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import AuthShell, {
  ArrowIcon,
  AlertIcon,
  EyeIcon,
  LockIcon,
  MailIcon,
  authStyles as s,
} from '../../components/ui/AuthShell'

export default function ResetPasswordPage() {
  const [ready, setReady] = useState(false)
  const [hasSession, setHasSession] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return
      setHasSession(Boolean(session))
      setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setHasSession(Boolean(session))
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  async function handleSave() {
    setError('')
    if (password.length < 6) {
      setError('Use at least 6 characters.')
      return
    }
    if (password !== confirm) {
      setError('Those two passwords don’t match.')
      return
    }
    setLoading(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (updateError) {
      setError(updateError.message)
      return
    }
    setSaved(true)
  }

  return (
    <AuthShell
      eyebrow="Password reset"
      heroEyebrow="Back in a moment"
      heroTitle="New password, same review wall."
      heroSub="Set it once and everything waiting for you is still exactly where you left it."
    >
      {saved ? (
        <div className={s.doneBody}>
          <span className={s.doneIcon}><LockIcon size={24} /></span>
          <h1 className={s.title}>Password updated</h1>
          <p className={s.sub} style={{ marginBottom: 20 }}>
            You’re all set. Log in with your new password to get back to your reviews.
          </p>
          <a className={s.btn} href="/login">
            Go to log in
            <ArrowIcon />
          </a>
        </div>
      ) : !ready ? (
        <p className={s.sub}>Checking your reset link…</p>
      ) : !hasSession ? (
        <div className={s.doneBody}>
          <span className={s.doneIcon}><MailIcon size={24} /></span>
          <h1 className={s.title}>Open the email link</h1>
          <p className={s.sub} style={{ marginBottom: 20 }}>
            This page needs the link from your reset email. Request a fresh one from the login
            screen and it will bring you straight back here.
          </p>
          <a className={s.btn} href="/login">
            Back to log in
            <ArrowIcon />
          </a>
        </div>
      ) : (
        <>
          <h1 className={s.title}>Choose a new password</h1>
          <p className={s.sub}>Something you’ll remember. At least 6 characters.</p>

          {error && (
            <div className={s.error} role="alert">
              <AlertIcon />
              <span>{error}</span>
            </div>
          )}

          <div className={s.field}>
            <label className={s.fieldLabel} htmlFor="new-password">New password</label>
            <div className={s.control}>
              <span className={s.icon}><LockIcon /></span>
              <input
                id="new-password"
                type={showPass ? 'text' : 'password'}
                className={s.input}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                autoFocus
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

          <div className={s.field}>
            <label className={s.fieldLabel} htmlFor="confirm-password">Confirm password</label>
            <div className={s.control}>
              <span className={s.icon}><LockIcon /></span>
              <input
                id="confirm-password"
                type={showPass ? 'text' : 'password'}
                className={s.input}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Type it again"
                autoComplete="new-password"
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              />
            </div>
          </div>

          <button className={s.btn} onClick={handleSave} disabled={!password || !confirm || loading}>
            {loading ? (<><span className={s.spinner} />Saving…</>) : (<>Save new password<ArrowIcon /></>)}
          </button>
        </>
      )}
    </AuthShell>
  )
}

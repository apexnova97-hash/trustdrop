'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import AuthShell, {
  AlertIcon,
  ArrowIcon,
  authStyles as s,
} from '../../../components/ui/AuthShell'

/* Google sends the browser back here. Supabase has already read the tokens in
   the URL by the time getSession() resolves, so a session means sign-in worked.
   No session means Google or Supabase refused — show why, and offer the way out. */

function reasonFromUrl() {
  if (typeof window === 'undefined') return ''
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const query = new URLSearchParams(window.location.search)
  // A PKCE failure (the default for this client) arrives as a code, not prose.
  if (!hash.get('error_description') && !query.get('error_description') && (hash.get('error') || query.get('error') || query.get('code'))) {
    return 'The sign-in link was already used or has expired. Start again from the button on this page.'
  }
  return (
    hash.get('error_description') ||
    query.get('error_description') ||
    hash.get('error') ||
    query.get('error') ||
    ''
  )
}

function friendly(raw) {
  const text = String(raw || '').toLowerCase()
  if (text.includes('access_denied') || text.includes('denied access') || text.includes('user cancelled')) {
    return 'You closed the Google window before finishing, so nothing was connected.'
  }
  if (text.includes('provider is not enabled') || text.includes('unsupported provider')) {
    return 'Google sign-in is not switched on for this workspace yet.'
  }
  return raw
}

export default function AuthCallbackPage() {
  const [status, setStatus] = useState('working') // working | done | failed
  const [reason, setReason] = useState('')

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return
      if (session) {
        setStatus('done')
        window.location.replace('/dashboard')
        return
      }
      const raw = reasonFromUrl()
      setReason(friendly(raw) || 'Google did not send us a session. That can happen if the window was closed early.')
      setStatus('failed')
    })

    return () => {
      active = false
    }
  }, [])

  if (status === 'failed') {
    return (
      <AuthShell
        eyebrow="One more step"
        heroEyebrow="Still here to help"
        heroTitle="Google got you most of the way."
        heroSub="Your email and password always work, so you are never locked out."
      >
        <div className={s.doneBody}>
          <span className={`${s.doneIcon} ${s.doneIconError}`}>
            <AlertIcon size={24} />
          </span>
          <h1 className={s.title}>Google sign-in didn&rsquo;t finish</h1>
          <p className={s.sub} style={{ marginBottom: 10 }}>{reason}</p>
          <p className={s.sub} style={{ marginBottom: 18 }}>
            Try again, or log in with the email and password you used to sign up.
          </p>
          <a className={s.btn} href="/login">
            Back to log in
            <ArrowIcon />
          </a>
          <p className={s.switch}>
            No account yet?{' '}
            <a href="/signup" className={s.link}>Create one free</a>
          </p>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      eyebrow="One more step"
      heroEyebrow="Just a moment"
      heroTitle="Your reviews are waiting on the other side."
      heroSub="We are finishing the handshake with Google now."
    >
      <div className={s.doneBody}>
        <span className={s.doneIcon}><span className={s.spinnerDark} /></span>
        <h1 className={s.title}>
          {status === 'done' ? "You\u2019re in" : 'Signing you in'}
        </h1>
        <p className={s.sub} style={{ marginBottom: 0 }}>
          {status === 'done'
            ? 'Opening your dashboard…'
            : 'Checking with Google and setting up your workspace.'}
        </p>
      </div>
    </AuthShell>
  )
}

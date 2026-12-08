'use client'

import { useEffect } from 'react'
import { supabase } from '../../lib/supabase'

/* Backs the "Keep me signed in" checkbox on the sign-in screen.

   Supabase always stores its session in localStorage, so it survives closing
   the browser whether we like it or not. The sign-in form therefore writes two
   cookies when the box is unticked: a year-long "ephemeral" flag and a session
   cookie. Browsers drop session cookies on exit, so on the next visit the flag
   is still there but the session cookie is not — that difference is the signal
   to sign out. Ticking the box clears both.

   Doing nothing is the default: no flag means the user wanted to be remembered. */
function readCookie(name) {
  if (typeof document === 'undefined') return ''
  const match = document.cookie.split('; ').find((item) => item.startsWith(`${name}=`))
  return match ? match.slice(name.length + 1) : ''
}

export default function SessionGuard() {
  useEffect(() => {
    if (readCookie('td_ephemeral') !== '1') return
    if (readCookie('td_live') === '1') return

    supabase.auth.signOut().finally(() => {
      document.cookie = 'td_ephemeral=; path=/; max-age=0; SameSite=Lax'
    })
  }, [])

  return null
}

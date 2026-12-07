'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import AuthScreen from '../../components/ui/AuthScreen'

/* `/auth` is what the marketing nav and dashboard link to. It renders the same
   split screen and accepts ?mode=signup, which the old page supported. */
function AuthRoute() {
  const params = useSearchParams()
  const mode = params.get('mode') === 'signup' ? 'signup' : 'login'
  return <AuthScreen mode={mode} redirectIfSignedIn />
}

export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthRoute />
    </Suspense>
  )
}

import AuthScreen from '../../components/ui/AuthScreen'

/* `/auth` is what the marketing nav and dashboard link to. It renders the same
   split screen as /login and /signup, and accepts ?mode=signup.

   The mode is read from searchParams on the server so the very first paint is
   correct — no Suspense fallback, no logged-out flash, no hydration mismatch. */
export default async function AuthPage({ searchParams }) {
  const params = await searchParams
  const mode = params?.mode === 'signup' ? 'signup' : 'login'
  return <AuthScreen mode={mode} redirectIfSignedIn />
}

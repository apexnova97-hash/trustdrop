import AuthScreen from '../../components/ui/AuthScreen'

export const metadata = { title: 'Log in — TrustDrop' }

export default function LoginPage() {
  return <AuthScreen mode="login" redirectIfSignedIn />
}

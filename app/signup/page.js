import AuthScreen from '../../components/ui/AuthScreen'

export const metadata = { title: 'Create your account — TrustDrop' }

export default function SignupPage() {
  return <AuthScreen mode="signup" redirectIfSignedIn />
}

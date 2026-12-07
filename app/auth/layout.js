/* `/auth` serves both log in and ?mode=signup, so the title stays neutral. */
export const metadata = { title: 'Account — TrustDrop' }

export default function AuthLayout({ children }) {
  return children
}

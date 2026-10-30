import { useState } from 'react'
import { sendEmailVerification, sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import StandaloneLayout from '../../components/StandaloneLayout'
import Icon from '../../components/Icon'

export default function Account() {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function send(action: 'reset' | 'verify') {
    if (!user || busy) return
    setBusy(true)
    setNotice('')
    setError('')
    try {
      if (action === 'reset' && user.email) {
        await sendPasswordResetEmail(auth, user.email)
        setNotice('Password reset email sent. Check your inbox and spam folder.')
      } else if (action === 'verify') {
        await sendEmailVerification(user)
        setNotice('Verification email sent. Follow the link, then reload this page.')
      }
    } catch {
      setError('That action could not be completed. Please wait a moment and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <StandaloneLayout className="account-page">
      <div className="page-heading"><div>
        <p className="eyebrow mb-2">Your account</p>
        <h1>Account & security</h1>
        <p>Manage your email verification and password.</p>
      </div></div>
      <div className="surface p-6 sm:p-8">
        <section aria-labelledby="account-email">
          <h2 id="account-email" className="text-xl text-primary">Email address</h2>
          <p className="mt-3 break-all text-sm">{user?.email}</p>
          <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <Icon name={user?.emailVerified ? 'shield' : 'mail'} className="size-4" />
            {user?.emailVerified ? 'Email verified' : 'Email not yet verified'}
          </p>
          {!user?.emailVerified && <button type="button" className="button-secondary mt-5" disabled={busy} onClick={() => void send('verify')}>
            Send verification email
          </button>}
        </section>
        <section aria-labelledby="account-password" className="mt-8 border-t border-border pt-8">
          <h2 id="account-password" className="text-xl text-primary">Password</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">We’ll email you a link to choose a new password.</p>
          <button type="button" className="button-secondary mt-5" disabled={busy || !user?.email} onClick={() => void send('reset')}>
            Send password reset email
          </button>
        </section>
        {notice && <p role="status" className="notice-success mt-6">{notice}</p>}
        {error && <p role="alert" className="notice-error mt-6">{error}</p>}
      </div>
    </StandaloneLayout>
  )
}

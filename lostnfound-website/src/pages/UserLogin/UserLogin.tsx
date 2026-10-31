import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { FirebaseError } from 'firebase/app'
import { auth } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import AppHeader from '../../components/AppHeader'
import Footer from '../../components/Footer'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'

export default function Login() {
  const { user, loading } = useAuth()
  const location = useLocation()
  const candidate = location.state?.returnTo
  const returnTo =
    typeof candidate === 'string' &&
    candidate.startsWith('/') &&
    !candidate.startsWith('//')
      ? candidate
      : '/loggedin'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reset, setReset] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetNotice, setResetNotice] = useState('')
  const [resetError, setResetError] = useState('')
  const [resetBusy, setResetBusy] = useState(false)
  const inFlight = useRef(false)
  async function login(event: FormEvent) {
    event.preventDefault()
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch (error) {
      const code = error instanceof FirebaseError ? error.code : ''
      setError(
        code === 'auth/too-many-requests'
          ? 'Too many attempts. Please wait a moment before trying again.'
          : code === 'auth/network-request-failed'
            ? 'We could not connect. Check your internet connection and try again.'
            : 'We couldn’t sign you in. Check your email and password, or reset your password below.',
      )
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  async function resetPassword(event: FormEvent) {
    event.preventDefault()
    if (resetBusy) return
    setResetBusy(true)
    setResetError('')
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim())
      setResetNotice(
        'If an account uses this email, you’ll receive password reset instructions. Check your spam folder too.',
      )
    } catch {
      setResetError(
        'The request could not be completed. Check the email address and your connection, then try again.',
      )
    } finally {
      setResetBusy(false)
    }
  }
  if (!loading && user) return <Navigate to={returnTo} replace />
  return (
    <div className="auth-page">
      <AppHeader />
      <main className="auth-layout">
        <section className="auth-story">
          <p className="eyebrow mb-5!">WELCOME BACK TO YOUR PEOPLE</p>
          <h1>
            A little lost.
            <br />A little found.
            <br />
            <em>All connected.</em>
          </h1>
          <p>
            Your community is right here. Pick up a conversation, follow a clue,
            or help something find its way home.
          </p>
          <div className="mt-9 flex items-center gap-3">
            <span className="rounded-xl bg-[#eee6d7] p-3 text-accent">
              <Icon name="heart" />
            </span>
            <span className="text-xs text-muted-foreground">
              Good things happen when we look out for each other.
            </span>
          </div>
        </section>
        <section className="auth-panel">
          <p className="eyebrow mb-2">MAKE YOURSELF AT HOME</p>
          <h2 className="text-3xl text-primary">Welcome back.</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            New around here?{' '}
            <Link
              to="/signup"
              className="font-semibold text-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
          <form onSubmit={login} className="mt-8 space-y-5">
            <fieldset disabled={busy || loading} className="space-y-5">
              <label className="field-label" htmlFor="login-email">
                Email address
                <input
                  id="login-email"
                  type="email"
                  className="form-input"
                  autoComplete="username"
                  required
                  maxLength={254}
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError('')
                  }}
                />
              </label>
              <label className="field-label" htmlFor="login-password">
                Password
                <span className="relative block">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input pr-12"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setError('')
                    }}
                  />
                  <button
                    type="button"
                    className="absolute right-1 top-1 icon-button"
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    <Icon name="eye" className="size-4" />
                  </button>
                </span>
              </label>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email)
                    setReset(true)
                    setResetNotice('')
                    setResetError('')
                  }}
                  className="text-xs font-semibold text-primary"
                >
                  Forgot password?
                </button>
              </div>
              {error && (
                <p role="alert" className="notice-error">
                  {error}
                </p>
              )}
              <button
                type="submit"
                className="button-primary w-full py-3.5!"
                disabled={busy || loading}
              >
                {busy ? 'Signing you in…' : 'Log in'}
                <Icon name="arrow" className="size-4" />
              </button>
            </fieldset>
          </form>
          <p className="mt-7 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
            <Icon name="shield" className="size-3.5" />
            Your community. Your own little corner.
          </p>
        </section>
      </main>
      <Footer />
      {reset && (
        <Modal
          title="Let's get you back in."
          onClose={() => {
            if (!resetBusy) setReset(false)
          }}
        >
          <p className="text-sm leading-7 text-muted-foreground">
            Enter your account email and we’ll send instructions to reset your
            password.
          </p>
          {resetNotice ? (
            <>
              <p role="status" className="notice-success mt-5">
                {resetNotice}
              </p>
              <button
                onClick={() => setReset(false)}
                className="button-primary mt-5"
              >
                Back to login
              </button>
            </>
          ) : (
            <form onSubmit={resetPassword} className="mt-5 space-y-5">
              <label className="field-label" htmlFor="reset-email">
                Email address
                <input
                  id="reset-email"
                  className="form-input"
                  type="email"
                  required
                  autoComplete="email"
                  disabled={resetBusy}
                  value={resetEmail}
                  onChange={(event) => setResetEmail(event.target.value)}
                />
              </label>
              {resetError && (
                <p role="alert" className="notice-error">
                  {resetError}
                </p>
              )}
              <button className="button-primary" disabled={resetBusy}>
                {resetBusy ? 'Requesting reset…' : 'Send reset instructions'}
              </button>
            </form>
          )}
        </Modal>
      )}
    </div>
  )
}

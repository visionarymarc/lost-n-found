import useReducedMotion from '../hooks/useReducedMotion'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth, db } from '../firebase/config'
import { useAuth } from '../context/auth'
import { useProfile } from '../context/profile'
import Logo from './Logo'
import Avatar from './Avatar'
import Icon from './Icon'
import ConnectionStatus from './ConnectionStatus'
import ThemeToggle from './ThemeToggle'
import HeaderSearch from './HeaderSearch'
import { AnimatePresence, motion } from 'motion/react'
import { createNotificationService } from '../services/notifications'

export default function AppHeader({
  navigationDisabled = false,
}: {
  navigationDisabled?: boolean
}) {
  const { user } = useAuth()
  const { profile } = useProfile()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const [notificationState, setNotificationState] = useState({ uid: '', unread: false })
  const hasUnreadNotifications = notificationState.uid === user?.uid && notificationState.unread
  const reduced = useReducedMotion()
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (!menu.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [])
  useEffect(() => {
  if (!user) return

  const notifications = createNotificationService(db, user.uid)

  return notifications.subscribeToUnreadCount((count) => {
    setNotificationState({ uid: user.uid, unread: count > 0 })
  })
}, [user])
  async function logout() {
    setBusy(true)
    try {
      await signOut(auth)
      navigate('/')
    } catch {
      setError('Could not log out. Please retry.')
      setBusy(false)
    }
  }
  return (
    <header className="app-header">
      <ConnectionStatus />
      {import.meta.env.VITE_FIREBASE_USE_EMULATORS === 'true' && (
        <div className="bg-[#eee6d7] px-4 py-1 text-center text-[10px] text-[#705b36]">
          Local demo · Accounts and posts reset when local services restart.
        </div>
      )}
      <div className="header-content">
        <Link className="header-logo" to={user ? '/loggedin' : '/'} aria-label="Lost and Found home">
          <Logo size="sm" />
        </Link>
        {user && <HeaderSearch />}
        <div className="header-actions">
          {user ? (
            <>
              <Link to="/notifications" aria-label="Notifications" title="Notifications" className="icon-button relative">
                <Icon name="bell" />
                    {hasUnreadNotifications && (
                      <span aria-hidden="true" className="notification-dot" />
                    )}
              </Link>
              <ThemeToggle />
              <div className="relative flex items-center" ref={menu}>
                <button type="button" aria-label="User menu" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="user-avatar-button">
                  <Avatar name={profile.displayName} photo={profile.photoURL} className="size-10 text-sm" />
                </button>
                <AnimatePresence>
                {menuOpen && <motion.div role="menu" aria-label="User menu" className="user-menu"
                  initial={reduced ? false : { opacity: 0, y: -5, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: reduced ? 0 : -5 }} transition={{ duration: reduced ? 0 : 0.16 }}>
                  <div className="user-menu-identity"><Avatar name={profile.displayName} photo={profile.photoURL} /><span className="min-w-0"><strong>{profile.displayName}</strong><small>{user.email}</small></span></div>
                  <Link role="menuitem" to="/profile" onClick={() => setMenuOpen(false)}><Icon name="user" className="size-4" />Profile settings</Link>
                  <Link role="menuitem" to="/account" onClick={() => setMenuOpen(false)}><Icon name="shield" className="size-4" />Account & security</Link>
                  <Link role="menuitem" to="/help" onClick={() => setMenuOpen(false)}><Icon name="help" className="size-4" />Help & tips</Link>
                  <button role="menuitem" type="button" onClick={() => { setMenuOpen(false); void logout() }} disabled={busy}><Icon name="logout" className="size-4" />{busy ? 'Logging out…' : 'Log out'}</button>
                </motion.div>}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <ThemeToggle />
              <Link
                to="/profile"
                aria-label="Your profile"
                title="Your profile"
                className="icon-button"
              >
                <Icon name="user" />
              </Link>
              <button
                disabled={navigationDisabled}
                onClick={() => navigate('/login')}
                className="hidden text-sm font-semibold text-primary sm:block"
              >
                Log in
              </button>
              <button
                disabled={navigationDisabled}
                onClick={() => navigate('/signup')}
                className="button-primary"
              >
                Get started{' '}
                <Icon name="arrow" className="hidden size-4 sm:block" />
              </button>
            </>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="px-5 pb-3 text-center text-sm text-red-700">
          {error}
        </p>
      )}
    </header>
  )
}

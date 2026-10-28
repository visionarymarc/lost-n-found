import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase/config'
import { useAuth } from '../context/auth'
import { useProfile } from '../context/profile'
import Logo from './Logo'
import Avatar from './Avatar'
import Icon from './Icon'
import ConnectionStatus from './ConnectionStatus'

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
      <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-12">
        <Link to={user ? '/loggedin' : '/'} aria-label="Lost and Found home">
          <Logo size="sm" />
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          {user ? (
            <>
              <Link
                to="/report/new"
                className="button-primary hidden sm:inline-flex"
              >
                <Icon name="plus" className="size-4" /> Post an item
              </Link>
              <Link to="/notifications" aria-label="Notifications" title="Notifications" className="icon-button relative">
                <Icon name="bell" />
                <span aria-hidden="true" className="notification-dot" />
              </Link>
              <div className="relative" ref={menu}>
                <button type="button" aria-label="User menu" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="rounded-full ring-2 ring-transparent transition hover:ring-accent">
                  <Avatar name={profile.displayName} photo={profile.photoURL} className="size-10 text-sm" />
                </button>
                {menuOpen && <div role="menu" aria-label="User menu" className="user-menu">
                  <div className="user-menu-identity"><Avatar name={profile.displayName} photo={profile.photoURL} /><span className="min-w-0"><strong>{profile.displayName}</strong><small>{user.email}</small></span></div>
                  <Link role="menuitem" to="/profile" onClick={() => setMenuOpen(false)}><Icon name="user" className="size-4" />Profile settings</Link>
                  <button role="menuitem" type="button" onClick={() => { setMenuOpen(false); void logout() }} disabled={busy}><Icon name="logout" className="size-4" />{busy ? 'Logging out…' : 'Log out'}</button>
                </div>}
              </div>
            </>
          ) : (
            <>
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

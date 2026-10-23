import { useEffect, useState } from 'react'
import { signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { Link, Navigate } from 'react-router-dom'
import { auth, db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import Logo from '../../components/Logo'
import Card from '../../components/Card'
import CommunityFeed from './components/CommunityFeed'
import FeedIcon from './components/FeedIcon'

export default function LoggedIn() {
  const { user, loading } = useAuth()
  const [profile, setProfile] = useState<{ uid: string; firstName: string } | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  useEffect(() => {
    if (!user) return
    let active = true

    getDoc(doc(db, 'users', user.uid))
      .then(snapshot => {
        const firstName = snapshot.data()?.first_name
        if (active && typeof firstName === 'string' && firstName.trim()) {
          setProfile({ uid: user.uid, firstName: firstName.trim() })
        }
      })
      .catch(() => {
        // A missing or inaccessible profile should not block the signed-in home.
      })

    return () => { active = false }
  }, [user])

  async function logout() {
    setSigningOut(true)
    setLogoutError('')
    try {
      await signOut(auth)
    } catch {
      setLogoutError('Could not log out. Please try again.')
      setSigningOut(false)
    }
  }

  if (loading) {
    return <main className="grid min-h-screen place-items-center text-muted-foreground" role="status">Loading your home…</main>
  }

  if (!user) return <Navigate to={signingOut ? '/' : '/login'} replace />

  const firstName = (profile?.uid === user.uid ? profile.firstName : '')
    || user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'there'
  const initial = firstName.charAt(0).toUpperCase()

  return (
    <div className="min-h-screen">
      <a href="#community-feed" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:p-3 focus:text-white">
        Skip to community feed
      </a>
      <header className="sticky top-0 z-20 border-b border-border bg-card">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-5 lg:px-8">
          <Link to="/loggedin" aria-label="Lost and Found home" className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
            <Logo size="sm" />
          </Link>
          <div className="flex items-center gap-5">
            <span className="hidden text-xs text-muted-foreground sm:block">Lost items. Found connections.</span>
            <button onClick={logout} disabled={signingOut} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">
              <FeedIcon name="logout" className="size-4" />
              {signingOut ? 'Logging out…' : 'Log out'}
            </button>
          </div>
        </div>
      </header>

      {logoutError && <p role="alert" className="mx-auto max-w-7xl px-5 pt-4 text-sm text-red-700">{logoutError}</p>}

      <div className="mx-auto grid max-w-7xl gap-7 px-4 py-6 md:grid-cols-[190px_minmax(0,1fr)] lg:grid-cols-[200px_minmax(0,1fr)_260px] lg:px-8 lg:py-8">
        <aside className="hidden self-start md:sticky md:top-26 md:block">
          <nav aria-label="Main navigation" className="space-y-2">
            <Link to="/loggedin" aria-current="page" className="flex items-center gap-3 rounded-xl bg-secondary px-4 py-3 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary">
              <FeedIcon name="home" /> Home
            </Link>
            <Link to="/info" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
              <FeedIcon name="building" /> Organization info
            </Link>
          </nav>
          <div className="mt-8 border-t border-border px-4 pt-6">
            <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">A little community goes a long way</p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">Every item has a story. Help it find its way back.</p>
          </div>
          <div className="mt-10 flex items-center gap-3 px-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-white" aria-hidden="true">{initial}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{firstName}</p>
              <p className="truncate text-xs text-muted-foreground" title={user.email ?? undefined}>{user.email}</p>
            </div>
          </div>
        </aside>

        <main id="community-feed" tabIndex={-1} className="min-w-0 scroll-mt-24 focus:outline-none">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h1 className="text-3xl text-primary">Home</h1>
              <p className="mt-1 text-sm text-muted-foreground">A place to reconnect.</p>
            </div>
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-white text-sm font-semibold text-primary md:hidden" aria-hidden="true">{initial}</span>
          </div>

          <section className="mb-6 rounded-2xl border border-border bg-linear-to-br from-secondary to-white px-6 py-7">
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase"><span className="size-1.5 rounded-full bg-accent" /> Your community, connected</p>
            <h2 className="break-words text-3xl leading-tight text-primary">Welcome back, {firstName}.</h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">Looking for something? Or found something that belongs to someone else? You're in the right place.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/report/new?type=lost" className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">I lost something</Link>
              <Link to="/report/new?type=found" className="rounded-lg border border-primary bg-white px-5 py-3 text-sm font-semibold text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">I found something</Link>
            </div>
          </section>

          <CommunityFeed />
        </main>

        <aside className="space-y-5 self-start md:col-start-2 lg:sticky lg:top-26 lg:col-start-auto" aria-label="Community information">
          <Card className="overflow-hidden">
            <div className="border-b border-border bg-secondary/50 p-5">
              <span className="mb-3 inline-flex rounded-xl border border-border bg-white p-2.5 text-primary"><FeedIcon name="building" /></span>
              <h2 className="text-xl text-primary">Better together.</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Your organization's lost and found is a good place to start.</p>
            </div>
            <Link to="/info" className="flex items-center justify-between gap-2 px-5 py-4 text-sm font-semibold text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary">
              Organization information <FeedIcon name="arrow" className="size-4 shrink-0" />
            </Link>
          </Card>

          <Card className="p-5">
            <p className="mb-3 text-xs font-semibold tracking-widest text-muted-foreground uppercase">Good to know</p>
            <h2 className="text-xl text-primary">Small steps. Happy reunions.</h2>
            <ul className="mt-5 space-y-4 text-sm leading-6 text-muted-foreground">
              <li><span className="mb-1 block font-semibold text-foreground">Retrace your steps</span>Think about when and where you last had your item.</li>
              <li><span className="mb-1 block font-semibold text-foreground">Keep a detail to yourself</span>A unique detail can help confirm who an item belongs to.</li>
              <li><span className="mb-1 block font-semibold text-foreground">Check with your organization</span>Someone may have already handed it in.</li>
            </ul>
          </Card>
          <p className="px-1 text-xs leading-5 text-muted-foreground">A little care brings things back together.<br />Lost<span className="text-accent">&</span>Found</p>
        </aside>
      </div>
    </div>
  )
}

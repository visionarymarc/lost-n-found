import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { Link } from 'react-router-dom'
import AppHeader from './AppHeader'
import Icon from './Icon'

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <AppHeader />
      <div className="app-layout">
        <aside className="app-sidebar">
          <p className="eyebrow mb-5 px-3">Your corner of campus</p>
          <nav aria-label="Main navigation" className="space-y-1.5">
            {(
              [
                { to: '/loggedin', icon: 'compass', label: 'Discover' },
                { to: '/messages', icon: 'chat', label: 'Chats' },
                { to: '/info', icon: 'building', label: 'My community' },
                { to: '/help', icon: 'help', label: 'Help & tips' },
              ] as const
            ).map((item) => (
              <NavLink key={item.to} to={item.to} className="sidebar-link">
                <Icon name={item.icon} />
                {item.label}
                <Icon name="chevron" className="ml-auto size-3.5 opacity-40" />
              </NavLink>
            ))}
          </nav>
          <div className="game-sidebar-block">
            <div className="mb-3 flex items-center justify-between">
              <p className="eyebrow">Take five</p>
              <span className="game-live-dot" aria-label="Games available" />
            </div>
            <Link to="/games" className="game-sidebar-link">
              <span className="game-sidebar-icon"><Icon name="gamepad" /></span>
              <span className="min-w-0"><strong>Play room</strong><small>A 3D library adventure</small></span>
              <Icon name="chevron" className="ml-auto size-4 shrink-0 opacity-50" />
            </Link>
          </div>
          <p className="mt-8 px-3 text-[10px] leading-5 text-muted-foreground">
            A little community goes a long way.
            <br />© {new Date().getFullYear()} Lost&Found
          </p>
        </aside>
        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 focus:outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  )
}

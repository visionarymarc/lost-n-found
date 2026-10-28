import useReducedMotion from '../hooks/useReducedMotion'
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { motion } from 'motion/react'
import AppHeader from './AppHeader'
import Icon from './Icon'

export default function AppShell({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  const navigation = [
    { to: '/loggedin', icon: 'compass', label: 'Discover', short: 'Discover' },
    { to: '/messages', icon: 'chat', label: 'Chats', short: 'Chats' },
    { to: '/info', icon: 'building', label: 'My community', short: 'Community' },
    { to: '/help', icon: 'help', label: 'Help & tips', short: 'Help' },
  ] as const
  return (
    <div className="app-experience min-h-screen">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <AppHeader />
      <div className="app-layout">
        <aside className="app-sidebar">
          <p className="eyebrow mb-5 px-3">Your corner of campus</p>
          <nav aria-label="Main navigation" className="space-y-1.5">
            {navigation.map((item) => (
              <NavLink key={item.to} to={item.to} className="sidebar-link">
                {({ isActive }) => <>
                  {isActive && <motion.span className="navigation-highlight" layoutId="sidebar-highlight" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
                  <Icon name={item.icon} />
                  {item.label}
                  <Icon name="chevron" className="ml-auto size-3.5 opacity-40" />
                </>}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-invitation">
            <span className="invitation-icon"><Icon name="heart" className="size-5" /></span>
            <h2>A small act.<br />A big difference.</h2>
            <p>Found something? You could make someone’s day.</p>
            <Link to="/report/new?type=found">Share a found item <Icon name="arrow" className="size-4" /></Link>
          </div>
          <p className="mt-8 px-3 text-[10px] leading-5 text-muted-foreground">
            A little community goes a long way.
            <br />© {new Date().getFullYear()} Lost&Found
          </p>
        </aside>
        <motion.main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 focus:outline-none"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.35 }}
        >
          {children}
        </motion.main>
      </div>
      <nav className="mobile-dock" aria-label="Mobile navigation">
        {navigation.map((item) => <NavLink key={item.to} to={item.to}>
          {({ isActive }) => <>
            {isActive && <motion.span className="navigation-highlight" layoutId="mobile-highlight" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
            <Icon name={item.icon} className="size-5" />
            <span>{item.short}</span>
          </>}
        </NavLink>)}
      </nav>
    </div>
  )
}

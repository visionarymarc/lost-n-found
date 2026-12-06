import useReducedMotion from '../hooks/useReducedMotion'
import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import AppHeader from './AppHeader'
import Icon from './Icon'
import { useState } from 'react'
import OrganizationSelection from './OrganizationSelection'
import { useOrganization } from '../context/organization'

export default function AppShell({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  const [showOrganizationSelection, setShowOrganizationSelection] = useState(false)
  const navigate = useNavigate()
  const { isMarketplaceEnabled } = useOrganization()
  const navigation = [
    { to: '/loggedin', icon: 'compass', label: 'Discover', short: 'Discover' },
    { to: '/marketplace', icon: 'bag', label: 'Marketplace', short: 'Market' },
    { to: '/saved-posts', icon: 'bookmark', label: 'Saved posts', short: 'Saved' },
    { to: '/messages', icon: 'chat', label: 'Chats', short: 'Chats' },
    { to: '/info', icon: 'building', label: 'My communities', short: 'Communities' },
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
          <p className="eyebrow mb-5 px-3">Your corner</p>
          <nav aria-label="Main navigation" className="space-y-1.5">
            {navigation.map((item) => {
              if (item.to === '/marketplace' && !isMarketplaceEnabled) {
                return (
                  <div
                    key={item.to}
                    className="sidebar-link opacity-45 cursor-not-allowed select-none"
                    title="Marketplace is disabled for your active organization"
                    aria-disabled="true"
                  >
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                    <span className="ml-auto rounded bg-fill-muted px-1.5 py-0.5 text-[10px] font-semibold text-text-muted">
                      Disabled
                    </span>
                  </div>
                )
              }
              return (
                <NavLink key={item.to} to={item.to} className="sidebar-link">
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          className="navigation-highlight"
                          layoutId="sidebar-highlight"
                          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                        />
                      )}
                      <Icon name={item.icon} />
                      {item.label}
                      <Icon name="chevron" className="ml-auto size-3.5 opacity-40" />
                    </>
                  )}
                </NavLink>
              )
            })}
            <button
              type="button"
              className="sidebar-link organization-management-link"
              onClick={() => setShowOrganizationSelection(true)}
            >
              <Icon name="settings" />
              <span>Organization Management</span>
              <Icon name="chevron" className="ml-auto size-3.5 opacity-40" />
            </button>
          </nav>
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
      <nav
        className="mobile-dock"
        aria-label="Mobile navigation"
        style={{ gridTemplateColumns: `repeat(${navigation.length}, minmax(0, 1fr))` }}
      >
        {navigation.map((item) => {
          if (item.to === '/marketplace' && !isMarketplaceEnabled) {
            return (
              <div
                key={item.to}
                className="opacity-40 cursor-not-allowed flex flex-col items-center justify-center text-xs select-none"
                title="Marketplace is disabled for your active organization"
                aria-disabled="true"
              >
                <Icon name={item.icon} className="size-5" />
                <span>{item.short}</span>
              </div>
            )
          }
          return (
            <NavLink key={item.to} to={item.to}>
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      className="navigation-highlight"
                      layoutId="mobile-highlight"
                      transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                    />
                  )}
                  <Icon name={item.icon} className="size-5" />
                  <span>{item.short}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </nav>
      {showOrganizationSelection && (
        <OrganizationSelection
          onClose={() => setShowOrganizationSelection(false)}
          onSelect={(organizationId) => {
            setShowOrganizationSelection(false)
            navigate(`/organizations/${organizationId}/manage`)
          }}
        />
      )}
    </div>
  )
}

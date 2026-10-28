import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import useReducedMotion from '../hooks/useReducedMotion'
import AppHeader from './AppHeader'

export default function StandaloneLayout({ children, className = '' }: {
  children: ReactNode
  className?: string
}) {
  const reduced = useReducedMotion()
  return (
    <div className={`min-h-screen ${className}`}>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <AppHeader />
      <motion.main
        id="main-content"
        tabIndex={-1}
        className="standalone-content focus:outline-none"
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.3 }}
      >
        {children}
      </motion.main>
    </div>
  )
}

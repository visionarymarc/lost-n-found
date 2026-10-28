import type { CSSProperties, ReactNode } from 'react'
import { useTheme } from '../context/theme'
import SpotlightCard from './react-bits/SpotlightCard'

export default function SpotlightPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  const { theme } = useTheme()
  return (
    <SpotlightCard
      theme={theme}
      spotlightColor={theme === 'dark' ? '#91b7fa' : '#6f93cf'}
      intensity={0.18}
      borderGlow={0.4}
      spotlightSize={280}
      proximity={0}
      flare={false}
      className={className}
      style={{
        '--spotlight-card-surface': 'var(--card)',
        '--spotlight-card-border': 'var(--border)',
        '--spotlight-card-shadow': 'var(--elevation-soft)',
      } as CSSProperties}
    >
      {children}
    </SpotlightCard>
  )
}

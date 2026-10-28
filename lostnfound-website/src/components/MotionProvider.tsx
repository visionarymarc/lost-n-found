import type { ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import useReducedMotion from '../hooks/useReducedMotion'

export default function MotionProvider({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'} transition={{ duration: reduced ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </MotionConfig>
  )
}

import useReducedMotion from '../hooks/useReducedMotion'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import Icon from './Icon'
import { motion } from 'motion/react'

export default function Modal({
  title,
  onClose,
  children,
  className = '',
  wide = false,
  onArrow,
}: {
  title: string
  onClose: () => void
  wide?: boolean
  onArrow?: (offset: number) => void
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const reduced = useReducedMotion()
  useEffect(() => {
    const dialog = ref.current
    const previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    dialog?.showModal()
    return () => {
      dialog?.close()
      document.documentElement.style.overflow = previousOverflow
    }
  }, [])
  return (
    <motion.dialog
      ref={ref}
      initial={reduced ? false : { opacity: 0, scale: 0.97, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.2 }}
      className={`app-dialog ${className}`}
      style={wide ? { maxWidth: 'min(96vw, 1100px)' } : undefined}
      onKeyDown={(event) => {
        if (onArrow && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
          event.preventDefault()
          onArrow(event.key === 'ArrowLeft' ? -1 : 1)
        }
      }}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 id={id} className="text-2xl text-primary">
            {title}
          </h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </motion.dialog>
  )
}

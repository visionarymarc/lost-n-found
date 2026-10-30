import type { ReactNode } from 'react'
import Icon, { type IconName } from './Icon'

export default function FeedbackState({
  title,
  description,
  icon = 'compass',
  children,
  error = false,
}: {
  title: string
  description: string
  icon?: IconName
  children?: ReactNode
  error?: boolean
}) {
  return (
    <div className="empty-state" role={error ? 'alert' : 'status'}>
      <span className="empty-icon">
        <Icon name={icon} className="size-7" />
      </span>
      <h3 className="text-2xl text-primary">{title}</h3>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-muted-foreground">
        {description}
      </p>
      {children && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {children}
        </div>
      )}
    </div>
  )
}

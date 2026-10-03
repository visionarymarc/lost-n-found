// Reusable card used in the feature section
export function Card({ children, className = ''}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={`bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-sm ${className}`}
    >
      {children}
    </div>
  )
}

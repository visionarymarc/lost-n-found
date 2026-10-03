// Reusable card used in the feature section
export default function Card({ icon, title, description, cardPadding = ''}: {
    icon: string
    title: string
    description: string
    cardPadding?: string
}) {
  return (
    <div className={`bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-sm ${cardPadding}`}>
      <div className="text-3xl mb-4">{icon}</div>
      <h3 className="font-serif text-xl text-[var(--foreground)] mb-2">
        {title}
      </h3>
      <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
        {description}
      </p>
    </div>
  )
}

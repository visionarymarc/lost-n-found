export default function Avatar({
  name,
  photo,
  className = 'size-10 text-sm',
}: {
  name: string
  photo?: string
  className?: string
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || '?'
  return (
    <span className={`avatar ${className}`} aria-hidden="true">
      {photo ? (
        <img
          src={photo}
          alt=""
          className="size-full rounded-[inherit] object-cover"
        />
      ) : (
        initials
      )}
    </span>
  )
}

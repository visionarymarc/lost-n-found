// Logo used throughout the landing page
export default function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  // Change the logo text/icon size depending on where it is used
  const textSize =
    size === 'lg' ? 'text-4xl' :
    size === 'md' ? 'text-2xl' :
    'text-xl'

  return (
    <div className="flex items-center gap-2">
      {/* Lost&Found icon */}
      <svg
        width={size === 'lg' ? 44 : size === 'md' ? 32 : 24}
        height={size === 'lg' ? 44 : size === 'md' ? 32 : 24}
        viewBox="0 0 44 44"
        fill="none"
      >
        <circle cx="22" cy="22" r="22" fill="#1b3a8c" />
        <circle
          cx="16"
          cy="19"
          r="5"
          stroke="white"
          strokeWidth="2.5"
          fill="none"
        />
        <line
          x1="20"
          y1="23"
          x2="30"
          y2="33"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="30" cy="17" r="4" fill="#c8922a" />
        <line
          x1="30"
          y1="13"
          x2="30"
          y2="10"
          stroke="#c8922a"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      {/* Lost&Found text */}
      <span className={`${textSize} font-serif text-[var(--primary)] leading-none tracking-tight`}>
        Lost<span className="text-[var(--accent)]">&</span>Found
      </span>
    </div>
  )
}
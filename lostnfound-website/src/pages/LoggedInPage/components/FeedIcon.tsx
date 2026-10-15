const paths = {
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  building: 'M4 21V3h12v18M16 9h4v12M8 7h4M8 11h4M8 15h4M9 21v-2h2v2M2 21h20',
  logout: 'M9 5H4v14h5M13 8l4 4-4 4M8 12h13',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  search: 'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  headphones: 'M4 14v-3a8 8 0 0 1 16 0v3M4 12h3v9H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2ZM20 12h-3v9h3a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2Z',
  keys: 'M14 7a5 5 0 1 1-4-4 5 5 0 0 1 4 4ZM13 11l8 8v3h-4v-3h-3v-3l-3-3M8 7h.01',
  bag: 'M7 7V5a5 5 0 0 1 10 0v2M6 7h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 14h8v5H8ZM8 10h.01M16 10h.01',
}

export default function FeedIcon({ name, className = 'size-5 shrink-0' }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

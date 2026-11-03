const paths = {
  chart: 'M4 3v18h17M9 16v-5M14 16V7M19 16V4',
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm8 4a8 8 0 0 1-.1 1.2l1.5 1.2-1.5 2.6-1.8-.7a8 8 0 0 1-2.1 1.2l-.3 1.9h-3l-.3-1.9a8 8 0 0 1-2.1-1.2l-1.8.7-1.5-2.6 1.5-1.2a8 8 0 0 1 0-2.4L7 9.6 8.5 7l1.8.7a8 8 0 0 1 2.1-1.2l.3-1.9h3l.3 1.9a8 8 0 0 1 2.1 1.2l1.8-.7 1.5 2.6-1.5 1.2A8 8 0 0 1 20 12Z',
  building: 'M4 21V3h12v18M16 9h4v12M8 7h4M8 11h4M8 15h4M9 21v-2h2v2M2 21h20',
  logout: 'M9 5H4v14h5M13 8l4 4-4 4M8 12h13',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  arrowLeft: 'M20 12H4m6-6-6 6 6 6',
  search: 'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  headphones:
    'M4 14v-3a8 8 0 0 1 16 0v3M4 12h3v9H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2ZM20 12h-3v9h3a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2Z',
  keys: 'M14 7a5 5 0 1 1-4-4 5 5 0 0 1 4 4ZM13 11l8 8v3h-4v-3h-3v-3l-3-3M8 7h.01',
  bag: 'M7 7V5a5 5 0 0 1 10 0v2M6 7h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 14h8v5H8Z',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2',
  chat: 'M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5ZM8 11h8M8 14h5',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12 4 4L19 6',
  close: 'm6 6 12 12M6 18 18 6',
  edit: 'm16 3 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14Z',
  camera:
    'M4 6h3l2-3h6l2 3h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  school: 'm2 8 10-5 10 5-10 5ZM6 10v7c4 3 8 3 12 0v-7M22 8v8',
  briefcase: 'M8 6V3h8v3M3 7h18v14H3ZM3 12c6 3 12 3 18 0M10 13h4',
  mail: 'M3 4h18v16H3Zm0 2 9 7 9-7',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5',
  moon: 'M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  shield: 'M12 3 3 7v6c0 4 9 9 9 9s9-5 9-9V7ZM8 12l3 3 5-6',
  chevron: 'm9 5 7 7-7 7',
  heart:
    'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3M12 17h.01',
  send: 'm22 2-7 20-4-9-9-4ZM22 2 11 13',
  refresh: 'M21 4V9H16M20.49 15a9 9 0 1 1-2.12-9.36L21 9',
  globe:
    'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  grid: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  bookmark: 'M5 3h14v18l-7-4-7 4Z',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM16 8l-3 5-5 3 3-5Z',
  shirt: 'm8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c0 4-8 4-8 0Z',
  card: 'M3 5h18v14H3ZM3 9h18M7 15h3',
}
export type IconName = keyof typeof paths
export default function Icon({
  name,
  className = 'size-5 shrink-0',
}: {
  name: IconName
  className?: string
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}

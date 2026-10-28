import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'
function subscribe(onChange: () => void) {
  const preference = window.matchMedia(query)
  preference.addEventListener('change', onChange)
  return () => preference.removeEventListener('change', onChange)
}
const snapshot = () => window.matchMedia(query).matches

// Keep the entire experience in sync when the OS preference changes mid-session.
export default function useReducedMotion() {
  return useSyncExternalStore(subscribe, snapshot, () => true)
}

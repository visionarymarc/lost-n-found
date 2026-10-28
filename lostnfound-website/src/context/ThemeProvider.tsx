import { useEffect, useState, type ReactNode } from 'react'
import { ThemeContext, themeStorageKey, type Theme } from './theme'

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content', theme === 'dark' ? '#111827' : '#203b72',
    )
  }, [theme])

  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    function syncPreference() {
      let saved: string | null = null
      try { saved = localStorage.getItem(themeStorageKey) } catch { /* Storage is optional. */ }
      setTheme(saved === 'light' || saved === 'dark' ? saved : system.matches ? 'dark' : 'light')
    }
    function syncStorage(event: StorageEvent) {
      if (event.key === themeStorageKey || event.key === null) syncPreference()
    }
    system.addEventListener('change', syncPreference)
    window.addEventListener('storage', syncStorage)
    return () => {
      system.removeEventListener('change', syncPreference)
      window.removeEventListener('storage', syncStorage)
    }
  }, [])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try { localStorage.setItem(themeStorageKey, next) } catch { /* Keep working without storage. */ }
  }

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>
}

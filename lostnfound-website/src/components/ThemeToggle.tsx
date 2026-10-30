import { useTheme } from '../context/theme'
import Icon from './Icon'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  return (
    <button
      type="button"
      role="switch"
      aria-label="Night mode"
      aria-checked={theme === 'dark'}
      title={`Switch to ${theme === 'dark' ? 'light' : 'night'} mode`}
      onClick={toggleTheme}
      className="theme-toggle"
    >
      <span className="theme-toggle-track">
        <Icon name="sun" className="size-3.5" />
        <Icon name="moon" className="size-3.5" />
        <span className="theme-toggle-thumb" />
      </span>
    </button>
  )
}

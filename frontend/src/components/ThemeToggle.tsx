import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../lib/theme'
import { inkOrigin } from '../lib/theme/ink/inkOrigin'
import './theme-toggle.css'

export function ThemeToggle({ className = '', tooltip }: { className?: string; tooltip?: string }) {
  const { theme, toggleTheme } = useTheme()
  const isLight = theme === 'light'
  const label = isLight ? 'Switch to dark mode' : 'Switch to light mode'

  return (
    <button
      type="button"
      className={`fn-theme-toggle${isLight ? ' is-light' : ''}${className ? ` ${className}` : ''}`}
      onClick={(event) => toggleTheme(inkOrigin(event, event.currentTarget))}
      aria-label={label}
      aria-pressed={isLight}
      title={label}
      data-tooltip={tooltip ?? (isLight ? 'Dark mode' : 'Light mode')}
    >
      <span className="fn-theme-toggle-icons" aria-hidden="true">
        <Sun className="fn-theme-icon-sun" size={16} strokeWidth={1.85} />
        <Moon className="fn-theme-icon-moon" size={16} strokeWidth={1.85} />
      </span>
    </button>
  )
}

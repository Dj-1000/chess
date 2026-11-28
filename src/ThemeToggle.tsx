import type { ReactNode } from 'react'
import { THEMES, type ThemeId } from './themes'

const ORDER = Object.keys(THEMES) as ThemeId[]

// Each icon shows the theme that is active now
const ICONS: Record<ThemeId, ReactNode> = {
  hall: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
  paper: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  walnut: (
    <>
      <path d="M17 8h1a4 4 0 0 1 0 8h-1" />
      <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      <path d="M6 2v3M10 2v3M14 2v3" />
    </>
  ),
}

type Props = {
  themeId: ThemeId
  onChange: (id: ThemeId) => void
}

// One button in the header that moves to the next theme.
export default function ThemeToggle({ themeId, onChange }: Props) {
  const next = ORDER[(ORDER.indexOf(themeId) + 1) % ORDER.length]
  const label = `Theme: ${THEMES[themeId].name}. Switch to ${THEMES[next].name}`
  return (
    <button
      className="theme-toggle"
      onClick={() => onChange(next)}
      aria-label={label}
      title={label}
    >
      <svg
        key={themeId}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {ICONS[themeId]}
      </svg>
    </button>
  )
}
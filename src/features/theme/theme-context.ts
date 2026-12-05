import { createContext, useContext } from 'react'

export type Theme = 'dark' | 'light' | 'system'

/** Kept in sync with the inline script in index.html, which applies the theme before first paint. */
export const THEME_STORAGE_KEY = 'insurance.ui.theme'
export const DEFAULT_THEME: Theme = 'dark'

export type ThemeContextValue = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>.')
  return context
}

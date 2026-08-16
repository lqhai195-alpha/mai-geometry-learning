'use client'

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  COLOR_THEME_COOKIE,
  COLOR_THEMES,
  type ColorTheme,
  type ColorThemeVisuals,
} from '@/modules/theme/colorTheme'

type ColorThemeContextValue = {
  theme: ColorTheme
  setTheme: (theme: ColorTheme) => void
  visuals: ColorThemeVisuals
}

const ColorThemeContext = createContext<ColorThemeContextValue | null>(null)

export function ColorThemeProvider({
  children,
  initialTheme,
}: {
  children: ReactNode
  initialTheme: ColorTheme
}) {
  const [theme, setTheme] = useState<ColorTheme>(initialTheme)

  useEffect(() => {
    const root = document.documentElement
    const metaThemeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')

    root.dataset.colorTheme = theme
    document.cookie = `${COLOR_THEME_COOKIE}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`
    metaThemeColor?.setAttribute('content', COLOR_THEMES[theme].themeColor)

    return () => {
      delete root.dataset.colorTheme
      metaThemeColor?.setAttribute('content', COLOR_THEMES.blue.themeColor)
    }
  }, [theme])

  const value = useMemo(() => ({
    theme,
    setTheme,
    visuals: COLOR_THEMES[theme].visuals,
  }), [theme])

  return (
    <ColorThemeContext.Provider value={value}>
      <div className="student-theme-scope" data-color-theme={theme}>
        {children}
      </div>
    </ColorThemeContext.Provider>
  )
}

export function useColorTheme() {
  const value = useContext(ColorThemeContext)
  if (!value) throw new Error('useColorTheme must be used within ColorThemeProvider')
  return value
}

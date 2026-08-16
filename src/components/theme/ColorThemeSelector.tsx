'use client'

import { COLOR_THEMES, type ColorTheme } from '@/modules/theme/colorTheme'
import { useColorTheme } from './ColorThemeProvider'

const THEME_ORDER = Object.keys(COLOR_THEMES) as ColorTheme[]

export function ColorThemeSelector() {
  const { theme, setTheme } = useColorTheme()

  return (
    <fieldset className="color-theme-selector">
      <legend>Giao diện</legend>
      <p>Chọn bảng màu dễ nhìn nhất với thầy cô và học sinh.</p>
      <div>
        {THEME_ORDER.map((themeId) => {
          const option = COLOR_THEMES[themeId]
          const selected = theme === themeId
          return (
            <button
              key={themeId}
              type="button"
              className={selected ? 'is-selected' : undefined}
              data-theme-option={themeId}
              aria-pressed={selected}
              onClick={() => setTheme(themeId)}
            >
              <span className="color-theme-swatch" aria-hidden="true"><i /><i /><i /></span>
              <span><b>{option.label}</b><small>{option.description}</small></span>
              <span className="color-theme-check" aria-hidden="true">{selected ? '✓' : ''}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

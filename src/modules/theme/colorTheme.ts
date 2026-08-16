export const COLOR_THEME_COOKIE = 'geometry-color-theme'

export type ColorThemeVisuals = {
  viewerAccent: string
  ambientStroke: string
  ambientFill: string
}

export const COLOR_THEMES = {
  blue: {
    label: 'Xanh học thuật',
    description: 'Mát, rõ ràng và quen thuộc.',
    themeColor: '#F3F7FB',
    visuals: {
      viewerAccent: '#155A92',
      ambientStroke: 'rgba(21, 67, 119, 0.08)',
      ambientFill: 'rgba(17, 92, 146, 0.15)',
    } satisfies ColorThemeVisuals,
  },
  sunny: {
    label: 'Nắng hiện đại',
    description: 'Trắng sáng với điểm nhấn vàng hiện đại.',
    themeColor: '#FDFDFC',
    visuals: {
      viewerAccent: '#C99116',
      ambientStroke: 'rgba(122, 75, 0, 0.045)',
      ambientFill: 'rgba(160, 100, 0, 0.08)',
    } satisfies ColorThemeVisuals,
  },
  sage: {
    label: 'Rêu hiện đại',
    description: 'Dịu mắt, tập trung và gần gũi.',
    themeColor: '#FBFCF9',
    visuals: {
      viewerAccent: '#6B854F',
      ambientStroke: 'rgba(59, 82, 42, 0.05)',
      ambientFill: 'rgba(82, 107, 60, 0.09)',
    } satisfies ColorThemeVisuals,
  },
} as const

export type ColorTheme = keyof typeof COLOR_THEMES

export const DEFAULT_COLOR_THEME: ColorTheme = 'blue'

export function isColorTheme(value: unknown): value is ColorTheme {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(COLOR_THEMES, value)
}

export function parseColorTheme(value: string | null | undefined): ColorTheme {
  return isColorTheme(value) ? value : DEFAULT_COLOR_THEME
}

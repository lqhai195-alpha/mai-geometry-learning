import type { ReactNode } from 'react'
import { cookies } from 'next/headers'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { ColorThemeProvider } from '@/components/theme/ColorThemeProvider'
import { COLOR_THEME_COOKIE, parseColorTheme } from '@/modules/theme/colorTheme'
import { AmbientCanvas } from './AmbientCanvas'
import { StudentChrome } from './StudentChrome'

export async function StudentShell({ children, user }: { children: ReactNode; user?: LearningUser | null }) {
  const cookieStore = await cookies()
  const initialTheme = parseColorTheme(cookieStore.get(COLOR_THEME_COOKIE)?.value)

  return (
    <ColorThemeProvider initialTheme={initialTheme}>
      <div className="student-app-shell">
        <AmbientCanvas />
        <div className="student-app-layer">
          <StudentChrome initialUser={user}>{children}</StudentChrome>
        </div>
      </div>
    </ColorThemeProvider>
  )
}

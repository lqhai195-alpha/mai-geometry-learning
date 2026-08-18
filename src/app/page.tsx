import { PublicLanding } from '@/components/landing/PublicLanding'
import { ColorThemeProvider } from '@/components/theme/ColorThemeProvider'
import { getSignedLearningSession } from '@/lib/learningAuth'
import { safeNextPath } from '@/lib/safeNextPath'
import { COLOR_THEME_COOKIE, parseColorTheme } from '@/modules/theme/colorTheme'
import { cookies } from 'next/headers'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string; next?: string }>
}) {
  const query = await searchParams
  const session = await getSignedLearningSession()
  const nextPath = safeNextPath(query.next)
  const cookieStore = await cookies()
  const initialTheme = parseColorTheme(cookieStore.get(COLOR_THEME_COOKIE)?.value)

  return (
    <ColorThemeProvider initialTheme={initialTheme}>
      <PublicLanding user={session} nextPath={nextPath} autoOpenAuth={query.auth === '1'} />
    </ColorThemeProvider>
  )
}

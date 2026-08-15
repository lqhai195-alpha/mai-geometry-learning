import { PublicLanding } from '@/components/landing/PublicLanding'
import { getLearningSession } from '@/lib/learningAuth'
import { safeNextPath } from '@/lib/safeNextPath'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string; next?: string }>
}) {
  const query = await searchParams
  const session = await getLearningSession()
  const nextPath = safeNextPath(query.next)

  return <PublicLanding user={session} nextPath={nextPath} autoOpenAuth={query.auth === '1'} />
}

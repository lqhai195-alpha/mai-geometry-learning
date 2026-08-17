import { PublicLanding } from '@/components/landing/PublicLanding'
import { getSignedLearningSession } from '@/lib/learningAuth'
import { safeNextPath } from '@/lib/safeNextPath'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string; next?: string }>
}) {
  const query = await searchParams
  const session = await getSignedLearningSession()
  const nextPath = safeNextPath(query.next)

  return <PublicLanding user={session} nextPath={nextPath} autoOpenAuth={query.auth === '1'} />
}

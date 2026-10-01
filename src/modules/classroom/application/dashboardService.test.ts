import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDashboardForSession } from './dashboardService'

const originalAppMode = process.env.NEXT_PUBLIC_APP_MODE

afterEach(() => {
  if (originalAppMode === undefined) delete process.env.NEXT_PUBLIC_APP_MODE
  else process.env.NEXT_PUBLIC_APP_MODE = originalAppMode
  vi.restoreAllMocks()
})

describe('dashboard application service', () => {
  it('returns the read-only preview dashboard without a session', async () => {
    process.env.NEXT_PUBLIC_APP_MODE = 'preview'

    const dashboard = await getDashboardForSession(null)

    expect(dashboard?.role).toBe('preview')
    expect(dashboard?.assignments.length).toBeGreaterThan(0)
  })

  it('returns null for an anonymous production request', async () => {
    process.env.NEXT_PUBLIC_APP_MODE = 'production'

    await expect(getDashboardForSession(null)).resolves.toBeNull()
  })
})

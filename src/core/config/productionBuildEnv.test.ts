import { describe, expect, it } from 'vitest'
import { sanitizedProductionBuildEnv } from '../../../scripts/lib/production-build-env'

describe('sanitizedProductionBuildEnv', () => {
  it('keeps public build variables and removes runtime credentials', () => {
    const env = sanitizedProductionBuildEnv(
      {
        NODE_ENV: 'production',
        PATH: '/usr/bin',
        AUTH_SECRET: 'auth-secret',
        TURSO_AUTH_TOKEN: 'database-token',
        R2_SECRET_ACCESS_KEY: 'r2-secret',
        DEEPSEEK_API_KEY: 'deepseek-secret',
        AI_TUTOR_ENABLED: 'true',
        NEXT_PUBLIC_APP_MODE: 'preview',
      },
      {
        NEXT_PUBLIC_APP_MODE: 'production',
        NEXT_PUBLIC_SUPPORT_EMAIL: 'support@example.com',
        TURSO_URL: 'libsql://must-not-be-bundled',
      },
    )

    expect(env).toMatchObject({
      PATH: '/usr/bin',
      NEXT_PUBLIC_APP_MODE: 'production',
      NEXT_PUBLIC_SUPPORT_EMAIL: 'support@example.com',
    })
    expect(env.AUTH_SECRET).toBeUndefined()
    expect(env.TURSO_AUTH_TOKEN).toBeUndefined()
    expect(env.R2_SECRET_ACCESS_KEY).toBeUndefined()
    expect(env.TURSO_URL).toBeUndefined()
    expect(env.DEEPSEEK_API_KEY).toBeUndefined()
    expect(env.AI_TUTOR_ENABLED).toBeUndefined()
  })
})

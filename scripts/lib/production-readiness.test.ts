import { describe, expect, it } from 'vitest'
import { CORE_LESSON_KEYS } from '../../src/modules/curriculum/domain/lesson'
import { productionReadinessErrors, productionReadinessErrorsForWorker, type ProductionReleaseStatus } from './production-readiness'

function approvedStatus(): ProductionReleaseStatus {
  return {
    legalContentApproved: true,
    privacyContactRouteApproved: true,
    backupAndRestoreVerified: true,
    globalPracticeHubEnabled: true,
    curriculum: Object.fromEntries(CORE_LESSON_KEYS.map((key) => [key, 'approved'])),
    approvedBy: 'Chủ sở hữu',
    approvedAt: '2026-08-14T09:00:00+07:00',
  }
}

describe('production release gate', () => {
  it('accepts a fully approved and securely configured release', () => {
    expect(productionReadinessErrors({
      NEXT_PUBLIC_APP_MODE: 'production',
      AUTH_SECRET: 'a-secure-production-secret-with-32-chars',
      TURSO_URL: 'libsql://mai-production.example.turso.io',
      TURSO_AUTH_TOKEN: 'token',
      R2_ACCOUNT_ID: 'account-id',
      R2_ACCESS_KEY_ID: 'access-key',
      R2_SECRET_ACCESS_KEY: 'secret-key',
      PRACTICAL_MEDIA_BUCKET_NAME: 'mai-practical-private',
      ENABLE_LEGACY_TOOLS: 'false',
    }, approvedStatus())).toEqual([])
  })

  it('rejects preview/local infrastructure and pending curriculum', () => {
    const status = approvedStatus()
    status.curriculum.cube = 'pending'
    status.backupAndRestoreVerified = false

    const errors = productionReadinessErrors({
      NEXT_PUBLIC_APP_MODE: 'preview',
      AUTH_SECRET: 'short',
      TURSO_URL: 'file:./local.db',
      ENABLE_LEGACY_TOOLS: 'true',
    }, status)

    expect(errors.some((error) => error.includes('NEXT_PUBLIC_APP_MODE'))).toBe(true)
    expect(errors.some((error) => error.includes('database production'))).toBe(true)
    expect(errors.some((error) => error.includes('sao lưu'))).toBe(true)
    expect(errors.some((error) => error.includes('Bài cube'))).toBe(true)
  })

  it('accepts configured Worker secrets without requiring their values locally', () => {
    const vars = {
      NEXT_PUBLIC_APP_MODE: 'production',
      R2_ACCOUNT_ID: 'account-id',
      PRACTICAL_MEDIA_BUCKET_NAME: 'mai-practical-private',
      ENABLE_LEGACY_TOOLS: 'false',
    }
    const secrets = new Set(['AUTH_SECRET', 'TURSO_URL', 'TURSO_AUTH_TOKEN', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'])
    expect(productionReadinessErrorsForWorker(vars, secrets, approvedStatus())).toEqual([])
    secrets.delete('TURSO_AUTH_TOKEN')
    expect(productionReadinessErrorsForWorker(vars, secrets, approvedStatus())).toContain(
      'Worker production thiếu secret TURSO_AUTH_TOKEN.',
    )
  })

  it('requires a DeepSeek secret only when the tutor is enabled', () => {
    const vars = {
      NEXT_PUBLIC_APP_MODE: 'production',
      R2_ACCOUNT_ID: 'account-id',
      PRACTICAL_MEDIA_BUCKET_NAME: 'mai-practical-private',
      ENABLE_LEGACY_TOOLS: 'false',
      AI_TUTOR_ENABLED: 'true',
    }
    const secrets = new Set(['AUTH_SECRET', 'TURSO_URL', 'TURSO_AUTH_TOKEN', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'])
    expect(productionReadinessErrorsForWorker(vars, secrets, approvedStatus())).toContain(
      'Worker production thiếu secret DEEPSEEK_API_KEY khi bật gia sư AI.',
    )
    secrets.add('DEEPSEEK_API_KEY')
    expect(productionReadinessErrorsForWorker(vars, secrets, approvedStatus())).toEqual([])
  })
})

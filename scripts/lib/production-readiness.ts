import { CORE_LESSON_KEYS } from '../../src/modules/curriculum/domain/lesson'

export type ProductionReleaseStatus = {
  legalContentApproved: boolean
  privacyContactRouteApproved: boolean
  backupAndRestoreVerified: boolean
  globalPracticeHubEnabled: boolean
  curriculum: Record<string, 'pending' | 'approved'>
  approvedBy: string | null
  approvedAt: string | null
}

function hasValidEmail(value: string | undefined): boolean {
  return Boolean(value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
}

export function productionReadinessErrors(
  env: Readonly<Record<string, string | undefined>>,
  status: ProductionReleaseStatus,
): string[] {
  const errors = releaseConfigErrors(env, status)
  const tursoUrl = env.TURSO_URL?.trim() ?? ''

  if ((env.AUTH_SECRET?.trim().length ?? 0) < 32) {
    errors.push('AUTH_SECRET phải có ít nhất 32 ký tự.')
  }
  if (!tursoUrl || tursoUrl.startsWith('file:')) {
    errors.push('TURSO_URL phải trỏ tới database production từ xa, không dùng file local.')
  }
  if (!env.TURSO_AUTH_TOKEN?.trim()) {
    errors.push('Thiếu TURSO_AUTH_TOKEN cho database production.')
  }
  if (!env.R2_ACCESS_KEY_ID?.trim() || !env.R2_SECRET_ACCESS_KEY?.trim()) {
    errors.push('Thiếu thông tin ký URL riêng tư cho kho R2 bài thực hành.')
  }
  if (env.AI_TUTOR_ENABLED === 'true' && !env.DEEPSEEK_API_KEY?.trim()) {
    errors.push('Thiếu DEEPSEEK_API_KEY khi bật gia sư AI.')
  }
  return errors
}

export function productionReadinessErrorsForWorker(
  vars: Readonly<Record<string, string | undefined>>,
  secretNames: ReadonlySet<string>,
  status: ProductionReleaseStatus,
): string[] {
  const errors = releaseConfigErrors(vars, status)
  for (const name of ['AUTH_SECRET', 'TURSO_URL', 'TURSO_AUTH_TOKEN', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY']) {
    if (!secretNames.has(name)) errors.push(`Worker production thiếu secret ${name}.`)
  }
  if (vars.AI_TUTOR_ENABLED === 'true' && !secretNames.has('DEEPSEEK_API_KEY')) {
    errors.push('Worker production thiếu secret DEEPSEEK_API_KEY khi bật gia sư AI.')
  }
  return errors
}

function releaseConfigErrors(
  env: Readonly<Record<string, string | undefined>>,
  status: ProductionReleaseStatus,
): string[] {
  const errors: string[] = []
  if (env.NEXT_PUBLIC_APP_MODE !== 'production') {
    errors.push('NEXT_PUBLIC_APP_MODE phải là production.')
  }
  if (!env.R2_ACCOUNT_ID?.trim()) {
    errors.push('Thiếu R2_ACCOUNT_ID cho kho R2 bài thực hành.')
  }
  if (!env.PRACTICAL_MEDIA_BUCKET_NAME?.trim()) {
    errors.push('Thiếu tên bucket R2 riêng tư cho bài thực hành.')
  }
  if (env.ENABLE_LEGACY_TOOLS === 'true') {
    errors.push('ENABLE_LEGACY_TOOLS phải tắt trong production.')
  }
  if (!status.legalContentApproved) {
    errors.push('Chủ sở hữu chưa duyệt nội dung Quyền riêng tư và Điều khoản.')
  }
  if (!status.backupAndRestoreVerified) {
    errors.push('Chưa xác minh quy trình sao lưu và khôi phục dữ liệu production.')
  }
  if (!hasValidEmail(env.NEXT_PUBLIC_SUPPORT_EMAIL) && !status.privacyContactRouteApproved) {
    errors.push('Chưa duyệt kênh tiếp nhận yêu cầu về dữ liệu.')
  }
  for (const lessonKey of CORE_LESSON_KEYS) {
    if (status.curriculum[lessonKey] !== 'approved') {
      errors.push(`Bài ${lessonKey} chưa được chủ sở hữu/giáo viên duyệt.`)
    }
  }
  if (!status.approvedBy?.trim() || !status.approvedAt?.trim()) {
    errors.push('Thiếu người duyệt hoặc thời điểm duyệt bản phát hành.')
  }

  return errors
}

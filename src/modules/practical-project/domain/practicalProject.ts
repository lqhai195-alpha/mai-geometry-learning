export const PRACTICAL_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/bmp'] as const
export const PRACTICAL_VIDEO_MIME_TYPES = ['video/mp4'] as const
export const MAX_PRACTICAL_IMAGES = 4
export const MAX_PRACTICAL_VIDEOS = 1
export const MAX_PRACTICAL_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_PRACTICAL_VIDEO_BYTES = 50 * 1024 * 1024
export const MAX_PRACTICAL_VIDEO_SECONDS = 60
export const RETAINED_PRACTICAL_ATTEMPTS = 2

export type PracticalSubmissionStatus = 'uploading' | 'submitted' | 'redo_requested' | 'deleted'
export type PracticalAttemptStatus = PracticalSubmissionStatus | 'pruning' | 'pruned'
export type PracticalAssetKind = 'image' | 'video'

export type PracticalAssetInput = {
  name: string
  mimeType: string
  byteSize: number
  durationSeconds?: number | null
}

export class PracticalDomainError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message)
    this.name = 'PracticalDomainError'
  }
}

export function practicalAssetKind(mimeType: string): PracticalAssetKind | null {
  if ((PRACTICAL_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType)) return 'image'
  if ((PRACTICAL_VIDEO_MIME_TYPES as readonly string[]).includes(mimeType)) return 'video'
  return null
}

export function validatePracticalAssets(assets: PracticalAssetInput[]): void {
  if (assets.length === 0) {
    throw new PracticalDomainError('MEDIA_REQUIRED', 'Em hãy chọn ít nhất một ảnh hoặc video của sản phẩm.')
  }

  let imageCount = 0
  let videoCount = 0
  for (const asset of assets) {
    const kind = practicalAssetKind(asset.mimeType)
    if (!kind) {
      throw new PracticalDomainError('MEDIA_TYPE_UNSUPPORTED', `Tệp ${asset.name} chưa đúng định dạng ảnh hoặc MP4.`)
    }
    if (!Number.isSafeInteger(asset.byteSize) || asset.byteSize <= 0) {
      throw new PracticalDomainError('MEDIA_SIZE_INVALID', `Dung lượng tệp ${asset.name} không hợp lệ.`)
    }
    if (kind === 'image') {
      imageCount += 1
      if (asset.byteSize > MAX_PRACTICAL_IMAGE_BYTES) {
        throw new PracticalDomainError('IMAGE_TOO_LARGE', `Ảnh ${asset.name} vượt quá 5 MB.`)
      }
      continue
    }

    videoCount += 1
    if (asset.byteSize > MAX_PRACTICAL_VIDEO_BYTES) {
      throw new PracticalDomainError('VIDEO_TOO_LARGE', `Video ${asset.name} vượt quá 50 MB.`)
    }
    if (asset.durationSeconds != null && asset.durationSeconds > MAX_PRACTICAL_VIDEO_SECONDS) {
      throw new PracticalDomainError('VIDEO_TOO_LONG', `Video ${asset.name} dài quá 60 giây.`)
    }
  }

  if (imageCount > MAX_PRACTICAL_IMAGES) {
    throw new PracticalDomainError('TOO_MANY_IMAGES', 'Mỗi lần nộp chỉ nhận tối đa 4 ảnh.')
  }
  if (videoCount > MAX_PRACTICAL_VIDEOS) {
    throw new PracticalDomainError('TOO_MANY_VIDEOS', 'Mỗi lần nộp chỉ nhận tối đa 1 video.')
  }
}

export function assertCanCreatePracticalAttempt(currentStatus: PracticalSubmissionStatus | null): void {
  if (currentStatus === 'uploading') {
    throw new PracticalDomainError('ATTEMPT_IN_PROGRESS', 'Một lần nộp đang được tải lên. Em hãy hoàn tất lần nộp này trước.')
  }
  if (currentStatus === 'submitted') {
    throw new PracticalDomainError('REDO_NOT_REQUESTED', 'Bài đã được nộp. Em chỉ cần làm lại khi giáo viên yêu cầu.')
  }
}

export function assertPracticalActivitySubmittable(kind: 'basic_build' | 'creative_build'): void {
  if (kind !== 'creative_build') {
    throw new PracticalDomainError(
      'PRACTICAL_ACTIVITY_NOT_SUBMITTABLE',
      'Phần dựng hình khối cơ bản chỉ là hướng dẫn và không nhận bài nộp.',
    )
  }
}

export function assertPracticalTransition(from: PracticalSubmissionStatus, to: PracticalSubmissionStatus): void {
  const valid = (from === 'uploading' && to === 'submitted')
    || (from === 'submitted' && to === 'redo_requested')
    || (from === 'redo_requested' && to === 'uploading')
  if (!valid) {
    throw new PracticalDomainError('INVALID_STATUS_TRANSITION', `Không thể chuyển trạng thái từ ${from} sang ${to}.`)
  }
}

export function normalizeRedoReason(reason: string): string {
  const normalized = reason.trim().replace(/\s+/g, ' ')
  if (normalized.length < 3) {
    throw new PracticalDomainError('REDO_REASON_REQUIRED', 'Giáo viên cần ghi rõ điều học sinh cần làm lại.')
  }
  if (normalized.length > 1000) {
    throw new PracticalDomainError('REDO_REASON_TOO_LONG', 'Nhận xét yêu cầu làm lại không được quá 1000 ký tự.')
  }
  return normalized
}

export function normalizePracticalComment(body: string): string {
  const normalized = body.trim().replace(/\s+/g, ' ')
  if (!normalized) throw new PracticalDomainError('COMMENT_REQUIRED', 'Nội dung nhận xét không được để trống.')
  if (normalized.length > 1000) throw new PracticalDomainError('COMMENT_TOO_LONG', 'Nhận xét không được quá 1000 ký tự.')
  return normalized
}

export function selectPracticalAttemptsToPrune(attempts: Array<{ id: string; attemptNumber: number; status: PracticalAttemptStatus }>): string[] {
  const retainedCandidates = attempts
    .filter((attempt) => attempt.status === 'submitted' || attempt.status === 'redo_requested')
    .sort((left, right) => right.attemptNumber - left.attemptNumber)
  return retainedCandidates.slice(RETAINED_PRACTICAL_ATTEMPTS).map((attempt) => attempt.id)
}

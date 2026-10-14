import type { PracticalActivity } from '@/modules/practical-project/domain/activityRegistry'

export type ActivityState = PracticalActivity & {
  submission: null | { id: string; status: 'uploading' | 'submitted' | 'redo_requested'; latestAttemptId: string | null; latestAttemptNumber: number }
  submissions: Array<{ id: string; status: 'uploading' | 'submitted' | 'redo_requested'; latestAttemptId: string | null; latestAttemptNumber: number; createdAt: number; updatedAt: number; authorId: string; authorName: string; canEdit: boolean }>
}

export type CommentMedia = { kind: 'image' | 'video'; mimeType: string; fileName: string; url: string; expiresAt: number }

export type SubmissionDetail = {
  submission: { id: string; status: string; latestAttemptId: string | null; latestAttemptNumber: number }
  attempts: Array<{ id: string; attemptNumber: number; submittedAt: number | null; updatedAt?: number; status: string; studentNote: string | null }>
  assets: Array<{ id: string; attemptId: string; kind: 'image' | 'video'; fileName: string; url: string; expiresAt: number }>
  comments: Array<{ id: string; attemptId: string; authorName: string; authorRole: string; kind: string; body: string; createdAt: number; media: CommentMedia | null }>
}

export type UploadIntent = { url: string; method: string; headers: Record<string, string> }
export type PreparedSubmission = { attemptId: string; uploadIntents: UploadIntent[] }

type PracticalFetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

async function responseData(response: Response, fallback: string): Promise<Record<string, unknown>> {
  const data = await response.json().catch(() => ({})) as Record<string, unknown>
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : fallback)
  return data
}

export async function loadPracticalActivities(
  lessonKey: string,
  assignmentId?: string | null,
  fetcher: PracticalFetcher = fetch,
): Promise<{ viewerMode: boolean; canComment: boolean; activities: ActivityState[] }> {
  const query = assignmentId ? `?assignmentId=${encodeURIComponent(assignmentId)}` : ''
  const response = await fetcher(`/api/practical/lessons/${lessonKey}${query}`, { cache: 'no-store' })
  const data = await responseData(response, 'Chưa tải được hoạt động thực hành.')
  return { viewerMode: Boolean(data.viewerMode), canComment: Boolean(data.canComment), activities: Array.isArray(data.activities) ? data.activities as ActivityState[] : [] }
}

export async function preparePracticalSubmission(
  endpoint: string,
  payload: Record<string, unknown>,
  fetcher: PracticalFetcher = fetch,
): Promise<PreparedSubmission> {
  const response = await fetcher(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await responseData(response, 'Chưa tạo được lần nộp.')
  return data as unknown as PreparedSubmission
}

export async function uploadPracticalAsset(intent: UploadIntent, file: File, fetcher: PracticalFetcher = fetch): Promise<void> {
  const response = await fetcher(intent.url, { method: intent.method, headers: intent.headers, body: file })
  if (!response.ok) throw new Error(`Chưa tải được tệp ${file.name}. Bài cũ vẫn được giữ nguyên.`)
}

export async function finalizePracticalAttempt(attemptId: string, fetcher: PracticalFetcher = fetch): Promise<void> {
  const response = await fetcher(`/api/practical/submission-attempts/${attemptId}/finalize`, { method: 'POST' })
  await responseData(response, 'Chưa hoàn tất được lần nộp.')
}

export async function loadPracticalSubmission(submissionId: string, fetcher: PracticalFetcher = fetch): Promise<SubmissionDetail> {
  const response = await fetcher(`/api/practical/submissions/${submissionId}`, { cache: 'no-store' })
  const data = await responseData(response, 'Chưa tải được bài đã nộp.')
  return data as unknown as SubmissionDetail
}

export async function addPracticalComment(
  submissionId: string,
  attemptId: string,
  body: string,
  fetcher: PracticalFetcher = fetch,
  media?: File | null,
): Promise<void> {
  const form = media ? new FormData() : null
  form?.set('attemptId', attemptId)
  form?.set('body', body)
  if (media) form?.set('media', media)
  const response = await fetcher(`/api/practical/submissions/${submissionId}/comments`, {
    method: 'POST',
    headers: form ? undefined : { 'Content-Type': 'application/json' },
    body: form ?? JSON.stringify({ attemptId, body }),
  })
  await responseData(response, 'Chưa gửi được nhận xét.')
}

export async function editPracticalPost(submissionId: string, note: string | null, fetcher: PracticalFetcher = fetch): Promise<void> {
  const response = await fetcher(`/api/practical/submissions/${submissionId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note }),
  })
  await responseData(response, 'Chưa sửa được bài đăng.')
}

export async function deletePracticalPost(submissionId: string, fetcher: PracticalFetcher = fetch): Promise<void> {
  const response = await fetcher(`/api/practical/submissions/${submissionId}`, { method: 'DELETE' })
  await responseData(response, 'Chưa xoá được bài đăng.')
}

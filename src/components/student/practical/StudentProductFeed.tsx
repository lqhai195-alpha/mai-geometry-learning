'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { validatePracticalAssets, type PracticalAssetInput } from '@/modules/practical-project/domain/practicalProject'
import { deletePracticalPost, editPracticalPost, loadPracticalSubmission, addPracticalComment, finalizePracticalAttempt, preparePracticalSubmission, uploadPracticalAsset, type SubmissionDetail } from './practicalApi'

type FeedPost = {
  id: string
  status: 'uploading' | 'submitted' | 'redo_requested'
  latestAttemptId: string | null
  latestAttemptNumber: number
  createdAt: number
  updatedAt: number
  authorId: string
  authorName: string
  canEdit: boolean
}

const POSTS_PER_PAGE = 10

async function assetInput(file: File): Promise<PracticalAssetInput> {
  let durationSeconds: number | null = null
  if (file.type === 'video/mp4') {
    durationSeconds = await new Promise((resolve) => {
      const video = document.createElement('video')
      const url = URL.createObjectURL(file)
      video.preload = 'metadata'
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(url)
        resolve(Number.isFinite(video.duration) ? Math.round(video.duration * 10) / 10 : null)
      }
      video.onerror = () => { URL.revokeObjectURL(url); resolve(null) }
      video.src = url
    })
  }
  return { name: file.name, mimeType: file.type, byteSize: file.size, durationSeconds }
}

function formatMoment(timestamp: number | null | undefined) {
  if (!timestamp) return 'Vừa đăng'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(timestamp * 1000))
}

function roleLabel(role: string) {
  if (role === 'teacher') return 'Giáo viên'
  if (role === 'admin') return 'Quản trị viên'
  return 'Học sinh'
}

export function StudentProductFeed({
  posts,
  studentName,
  canComment,
  canPost,
  activityVersionId,
  assignmentId,
  onChanged,
  composer,
}: {
  posts: FeedPost[]
  studentName?: string | null
  canComment: boolean
  canPost: boolean
  activityVersionId: string
  assignmentId?: string | null
  onChanged: () => void
  composer: ReactNode
}) {
  const [details, setDetails] = useState<Record<string, SubmissionDetail>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({})
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingNote, setEditingNote] = useState('')
  const [editingFiles, setEditingFiles] = useState<File[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [visibleCount, setVisibleCount] = useState(POSTS_PER_PAGE)
  const [postToReveal, setPostToReveal] = useState<string | null>(null)

  const orderedPosts = useMemo(() => [...posts].sort((left, right) => left.createdAt - right.createdAt), [posts])
  const visiblePosts = useMemo(() => orderedPosts.slice(0, visibleCount), [orderedPosts, visibleCount])
  const otherPosts = useMemo(() => orderedPosts.filter((post) => !post.canEdit).slice(0, 5), [orderedPosts])
  const authorCount = useMemo(() => new Set(orderedPosts.map((post) => post.authorId)).size, [orderedPosts])

  useEffect(() => {
    if (!postToReveal) return
    document.getElementById(`student-product-post-${postToReveal}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setPostToReveal(null)
  }, [postToReveal, visibleCount])

  function revealPost(postId: string) {
    const index = orderedPosts.findIndex((post) => post.id === postId)
    if (index < 0) return
    setVisibleCount((count) => Math.max(count, index + 1))
    setPostToReveal(postId)
  }

  async function loadDetails() {
    if (visiblePosts.length === 0) {
      setDetails({})
      return
    }
    setLoading(true)
    setError(null)
    try {
      const entries = await Promise.all(visiblePosts.map(async (post) => [post.id, await loadPracticalSubmission(post.id)] as const))
      setDetails((current) => ({ ...current, ...Object.fromEntries(entries) }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được bảng tin sản phẩm.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadDetails() }, [visiblePosts.map((post) => `${post.id}:${post.updatedAt}`).join('|')])

  async function refreshPost(postId: string) {
    const detail = await loadPracticalSubmission(postId)
    setDetails((current) => ({ ...current, [postId]: detail }))
  }

  async function sendComment(post: FeedPost) {
    const body = commentDrafts[post.id]?.trim() ?? ''
    const attemptId = details[post.id]?.attempts[0]?.id ?? post.latestAttemptId
    if (!body || !attemptId) return
    setBusyId(post.id)
    try {
      await addPracticalComment(post.id, attemptId, body)
      setCommentDrafts((current) => ({ ...current, [post.id]: '' }))
      await refreshPost(post.id)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được bình luận.')
    } finally {
      setBusyId(null)
    }
  }

  async function saveEdit(postId: string) {
    setBusyId(postId)
    try {
      if (editingFiles.length) {
        const assets = await Promise.all(editingFiles.map(assetInput))
        validatePracticalAssets(assets)
        const prepared = await preparePracticalSubmission(`/api/practical/submissions/${postId}/edit`, {
          activityVersionId,
          assignmentId: assignmentId ?? null,
          checklist: {},
          studentNote: editingNote.trim() || null,
          assets,
        })
        for (let index = 0; index < prepared.uploadIntents.length; index += 1) {
          const file = editingFiles[index]
          const intent = prepared.uploadIntents[index]
          if (!file || !intent) throw new Error('Danh sách tệp đã thay đổi. Em hãy thử lại.')
          await uploadPracticalAsset(intent, file)
        }
        await finalizePracticalAttempt(prepared.attemptId)
      } else {
        await editPracticalPost(postId, editingNote.trim() || null)
      }
      setEditingId(null)
      setEditingFiles([])
      await refreshPost(postId)
      onChanged()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa sửa được bài đăng.')
    } finally {
      setBusyId(null)
    }
  }

  async function chooseEditFiles(fileList: FileList | null) {
    const files = Array.from(fileList ?? [])
    try {
      if (files.length) validatePracticalAssets(await Promise.all(files.map(assetInput)))
      setEditingFiles(files)
      setError(null)
    } catch (reason) {
      setEditingFiles([])
      setError(reason instanceof Error ? reason.message : 'Tệp đã chọn chưa hợp lệ.')
    }
  }

  async function removePost(postId: string) {
    if (!window.confirm('Xoá bài đăng này? Ảnh/video và bình luận của bài sẽ được xoá khỏi bảng tin.')) return
    setBusyId(postId)
    try {
      await deletePracticalPost(postId)
      onChanged()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa xoá được bài đăng.')
    } finally {
      setBusyId(null)
    }
  }

  return <section className="student-products-layout" aria-label="Bảng tin sản phẩm sáng tạo">
    <div className="student-products-main">
      {composer}
      <div className="student-product-feed" aria-labelledby="student-product-feed-title">
        <header className="student-product-feed-heading">
          <div><h3 id="student-product-feed-title">Bài viết</h3><p>Bài đăng sớm nhất hiển thị trước</p></div>
          <div className="student-product-feed-heading-actions"><strong>{orderedPosts.length} bài</strong><button type="button" onClick={onChanged} aria-label="Làm mới bảng tin">Làm mới</button></div>
        </header>
        {error && <p className="student-product-feed-error" role="alert">{error}</p>}
        {loading && <div className="student-product-feed-loading">Đang tải bảng tin...</div>}
        {!loading && orderedPosts.length === 0 && <div className="student-product-feed-empty"><span aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" /><circle cx="8" cy="9" r="1.5" fill="currentColor" /><path d="m5 17 5-5 3.5 3 2.5-2 3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span><strong>Chưa có bài viết nào</strong><p>{canPost ? 'Hãy chia sẻ sản phẩm đầu tiên của em để mở đầu cuộc trò chuyện.' : 'Sản phẩm của các bạn sẽ xuất hiện ở đây.'}</p></div>}
        <div className="student-product-feed-list">
      {visiblePosts.map((post, index) => {
        const detail = details[post.id]
        const latestAttempt = detail?.attempts[0]
        const media = latestAttempt ? detail.assets.filter((asset) => asset.attemptId === latestAttempt.id) : []
        const comments = detail?.comments ?? []
        const isEditing = editingId === post.id
        const isBusy = busyId === post.id
        const isEdited = Boolean(latestAttempt?.submittedAt && latestAttempt.updatedAt && latestAttempt.updatedAt > latestAttempt.submittedAt)
        return <article className="student-product-feed-post" id={`student-product-post-${post.id}`} key={post.id}>
          <header className="student-product-feed-post-header">
            <div className="student-product-feed-author"><span aria-hidden="true">{(post.authorName || studentName || 'Em').trim().slice(0, 1).toUpperCase()}</span><div><strong>{post.authorName || studentName || 'Sản phẩm của em'}</strong><small>{formatMoment(post.createdAt)}{isEdited ? ' · Đã chỉnh sửa' : ''}</small></div></div>
            {post.canEdit && <details className="student-product-feed-actions"><summary aria-label="Tuỳ chọn bài viết">···</summary><div>{!isEditing && <button type="button" onClick={(event) => { event.currentTarget.closest('details')?.removeAttribute('open'); setEditingId(post.id); setEditingNote(latestAttempt?.studentNote ?? ''); setEditingFiles([]) }}>Chỉnh sửa bài viết</button>}<button type="button" className="is-danger" disabled={isBusy} onClick={() => void removePost(post.id)}>Xoá bài viết</button></div></details>}
          </header>
          {isEditing ? <div className="student-product-feed-edit"><textarea value={editingNote} maxLength={1000} rows={3} onChange={(event) => setEditingNote(event.target.value)} aria-label="Nội dung bài đăng" /><label className="student-product-feed-edit-media">Thay ảnh hoặc video <small>(không bắt buộc; nếu bỏ trống sẽ giữ media hiện tại)</small><input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" multiple disabled={isBusy} onChange={(event) => { void chooseEditFiles(event.target.files); event.currentTarget.value = '' }} /></label>{editingFiles.length > 0 && <p>{editingFiles.map((file) => file.name).join(', ')}</p>}<div><button type="button" disabled={isBusy} onClick={() => { setEditingId(null); setEditingFiles([]) }}>Huỷ</button><button type="button" className="is-primary" disabled={isBusy} onClick={() => void saveEdit(post.id)}>{isBusy ? 'Đang lưu...' : 'Lưu thay đổi'}</button></div></div> : latestAttempt?.studentNote && <p className="student-product-feed-note">{latestAttempt.studentNote}</p>}
          {media.length > 0 && <div className="student-product-feed-media">{media.map((asset) => asset.kind === 'video' ? <video key={asset.id} controls preload="metadata" src={asset.url} /> : <img key={asset.id} src={asset.url} alt={asset.fileName} loading="lazy" />)}</div>}
          <div className="student-product-feed-comments" aria-label="Bình luận trên bài đăng">
            <div className="student-product-feed-comment-count">{comments.length} bình luận</div>
            {canComment && <button type="button" className="student-product-feed-comment-action" onClick={() => document.getElementById(`student-product-comment-${post.id}`)?.focus()}><span aria-hidden="true">◯</span> Bình luận</button>}
            {comments.length > 0 && <div className="student-product-feed-comment-list">{comments.map((comment) => <div key={comment.id} className="student-product-feed-comment"><span className="student-product-feed-comment-avatar" aria-hidden="true">{comment.authorName.trim().slice(0, 1).toUpperCase()}</span><p><b>{comment.authorName}</b>{comment.authorRole !== 'student' && <small>{roleLabel(comment.authorRole)}</small>}<span>{comment.body}</span></p></div>)}</div>}
            {canComment && <div className="student-product-feed-comment-composer"><span className="student-product-feed-comment-avatar" aria-hidden="true">{(studentName || 'Em').trim().slice(0, 1).toUpperCase()}</span><textarea id={`student-product-comment-${post.id}`} rows={1} value={commentDrafts[post.id] ?? ''} onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))} placeholder="Viết bình luận..." aria-label={`Bình luận bài ${index + 1}`} /><button type="button" disabled={isBusy || !(commentDrafts[post.id] ?? '').trim()} onClick={() => void sendComment(post)}>Gửi</button></div>}
          </div>
        </article>
      })}
        </div>
        {visibleCount < orderedPosts.length && <button type="button" className="student-product-feed-more" onClick={() => setVisibleCount((count) => count + POSTS_PER_PAGE)}>Xem thêm bài viết</button>}
      </div>
    </div>
    <aside className="student-products-sidebar" aria-label="Thông tin bảng tin">
      <section className="student-products-community"><span>CỘNG ĐỒNG HÌNH KHỐI</span><h3>Cùng học, cùng sáng tạo</h3><p>Mỗi sản phẩm là một cách nhìn mới về hình khối. Xem bài của bạn và để lại góp ý cho nhau.</p><div><strong>{authorCount}<small>học sinh</small></strong><strong>{orderedPosts.length}<small>bài viết</small></strong></div></section>
      <section className="student-products-peers"><h3>Bài của các bạn</h3>{otherPosts.length ? <div>{otherPosts.map((post) => <button key={post.id} type="button" onClick={() => revealPost(post.id)}><span className="student-products-peer-avatar" aria-hidden="true">{post.authorName.trim().slice(0, 1).toUpperCase()}</span><span><b>{post.authorName}</b><small>{formatMoment(post.createdAt)}</small></span><span aria-hidden="true">›</span></button>)}</div> : <p>Chưa có bài của bạn khác. Khi có bài mới, em có thể mở nhanh từ đây.</p>}</section>
      <section className="student-products-tip"><span>GỢI Ý CHIA SẺ</span><p>Chụp rõ thành phẩm, kể cách em thực hiện và điều em thấy thú vị. Em có thể đăng nhiều bài cho cùng một hình khối.</p></section>
    </aside>
  </section>
}

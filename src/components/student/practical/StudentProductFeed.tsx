'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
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

function CommentAttachmentPreview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  return <div className="student-product-comment-attachment-preview">
    {url && (file.type === 'video/mp4' ? <video src={url} controls playsInline preload="metadata" /> : <img src={url} alt="Ảnh sắp gửi" />)}
    <span>{file.name}</span>
    <button type="button" onClick={onRemove} aria-label="Bỏ tệp đính kèm">×</button>
  </div>
}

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
  const [commentFiles, setCommentFiles] = useState<Record<string, File>>({})
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>({})
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingNote, setEditingNote] = useState('')
  const [editingFiles, setEditingFiles] = useState<File[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [visibleCount, setVisibleCount] = useState(POSTS_PER_PAGE)
  const [postToReveal, setPostToReveal] = useState<string | null>(null)
  const [zoomedImage, setZoomedImage] = useState<{ url: string; name: string } | null>(null)
  const [imageScale, setImageScale] = useState(1)
  const [failedMedia, setFailedMedia] = useState<Record<string, boolean>>({})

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
      setFailedMedia({})
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được bảng tin sản phẩm.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadDetails() }, [visiblePosts.map((post) => `${post.id}:${post.updatedAt}`).join('|')])

  useEffect(() => {
    const expiries = visiblePosts.flatMap((post) => [
      ...(details[post.id]?.assets.map((asset) => asset.expiresAt) ?? []),
      ...(details[post.id]?.comments.flatMap((comment) => comment.media ? [comment.media.expiresAt] : []) ?? []),
    ])
    if (!expiries.length) return
    const refreshAt = Math.min(...expiries) * 1000 - 30_000
    const timer = window.setTimeout(() => { void loadDetails() }, Math.max(1_000, refreshAt - Date.now()))
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() >= refreshAt) void loadDetails()
    }
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [details, visiblePosts])

  useEffect(() => {
    if (!zoomedImage) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setZoomedImage(null) }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [zoomedImage])

  async function refreshPost(postId: string) {
    const detail = await loadPracticalSubmission(postId)
    setDetails((current) => ({ ...current, [postId]: detail }))
    setFailedMedia((current) => {
      const next = { ...current }
      for (const asset of detail.assets) delete next[asset.id]
      for (const comment of detail.comments) delete next[comment.id]
      return next
    })
  }

  async function sendComment(post: FeedPost) {
    const body = commentDrafts[post.id]?.trim() ?? ''
    const attemptId = details[post.id]?.attempts[0]?.id ?? post.latestAttemptId
    const file = commentFiles[post.id]
    if ((!body && !file) || !attemptId) return
    setBusyId(post.id)
    try {
      await addPracticalComment(post.id, attemptId, body, fetch, file)
      setCommentDrafts((current) => ({ ...current, [post.id]: '' }))
      setCommentFiles((current) => { const next = { ...current }; delete next[post.id]; return next })
      setCommentErrors((current) => { const next = { ...current }; delete next[post.id]; return next })
      await refreshPost(post.id)
    } catch (reason) {
      setCommentErrors((current) => ({ ...current, [post.id]: reason instanceof Error ? reason.message : 'Chưa gửi được bình luận.' }))
    } finally {
      setBusyId(null)
    }
  }

  function chooseCommentFile(postId: string, file: File | undefined) {
    if (!file) return
    const kind = file.type.startsWith('image/') ? 'image' : file.type === 'video/mp4' ? 'video' : null
    if (!kind || file.size === 0 || file.size > (kind === 'image' ? 5 : 20) * 1024 * 1024) {
      setCommentErrors((current) => ({ ...current, [postId]: 'Bình luận nhận một ảnh tối đa 5 MB hoặc một video MP4 tối đa 20 MB.' }))
      return
    }
    setCommentErrors((current) => { const next = { ...current }; delete next[postId]; return next })
    setCommentFiles((current) => ({ ...current, [postId]: file }))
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
          {isEditing ? <div className="student-product-feed-edit"><textarea value={editingNote} maxLength={1000} rows={3} onChange={(event) => setEditingNote(event.target.value)} aria-label="Nội dung bài đăng" /><label className="student-product-feed-edit-media">Thay ảnh hoặc video <small>(không bắt buộc; nếu bỏ trống sẽ giữ media hiện tại)</small><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp,video/mp4" multiple disabled={isBusy} onChange={(event) => { void chooseEditFiles(event.target.files); event.currentTarget.value = '' }} /></label>{editingFiles.length > 0 && <p>{editingFiles.map((file) => file.name).join(', ')}</p>}<div><button type="button" disabled={isBusy} onClick={() => { setEditingId(null); setEditingFiles([]) }}>Huỷ</button><button type="button" className="is-primary" disabled={isBusy} onClick={() => void saveEdit(post.id)}>{isBusy ? 'Đang lưu...' : 'Lưu thay đổi'}</button></div></div> : latestAttempt?.studentNote && <p className="student-product-feed-note">{latestAttempt.studentNote}</p>}
          {media.length > 0 && <div className="student-product-feed-media">{media.map((asset) => failedMedia[asset.id]
            ? <p key={asset.id} className="student-product-feed-media-error">Chưa tải được {asset.kind === 'video' ? 'video' : 'ảnh'}. Em hãy bấm Làm mới; nếu vẫn lỗi, người đăng cần tải lại tệp trong phần Chỉnh sửa bài viết.</p>
            : asset.kind === 'video'
              ? <video key={asset.id} controls playsInline preload="metadata" src={asset.url} onError={() => setFailedMedia((current) => ({ ...current, [asset.id]: true }))} />
              : <button key={asset.id} type="button" className="student-product-feed-image" aria-label={'Xem lớn ' + asset.fileName} onClick={() => { setZoomedImage({ url: asset.url, name: asset.fileName }); setImageScale(1) }}><img src={asset.url} alt={asset.fileName} loading="lazy" onError={() => setFailedMedia((current) => ({ ...current, [asset.id]: true }))} /></button>)}</div>}
          <div className="student-product-feed-comments" aria-label="Bình luận trên bài đăng">
            <div className="student-product-feed-comment-count">{comments.length} bình luận</div>
            {comments.length > 0 && <div className="student-product-feed-comment-list">{comments.map((comment) => <div key={comment.id} className="student-product-feed-comment"><span className="student-product-feed-comment-avatar" aria-hidden="true">{comment.authorName.trim().slice(0, 1).toUpperCase()}</span><div className="student-product-feed-comment-bubble"><b>{comment.authorName}</b>{comment.authorRole !== 'student' && <small>{roleLabel(comment.authorRole)}</small>}{comment.body && <span>{comment.body}</span>}{comment.media && (failedMedia[comment.id]
              ? <em>Chưa tải được tệp. Hãy bấm Làm mới để thử lại.</em>
              : comment.media.kind === 'video'
                ? <video src={comment.media.url} controls playsInline preload="metadata" onError={() => setFailedMedia((current) => ({ ...current, [comment.id]: true }))} />
                : <button type="button" className="student-product-comment-image" aria-label={`Xem lớn ${comment.media.fileName}`} onClick={() => { setZoomedImage({ url: comment.media!.url, name: comment.media!.fileName }); setImageScale(1) }}><img src={comment.media.url} alt={comment.media.fileName} loading="lazy" onError={() => setFailedMedia((current) => ({ ...current, [comment.id]: true }))} /></button>)}</div></div>)}</div>}
            {canComment && <div className="student-product-comment-compose"><div className="student-product-feed-comment-composer"><span className="student-product-feed-comment-avatar" aria-hidden="true">{(studentName || 'Em').trim().slice(0, 1).toUpperCase()}</span><textarea id={`student-product-comment-${post.id}`} rows={1} value={commentDrafts[post.id] ?? ''} onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))} placeholder="Viết bình luận..." aria-label={`Bình luận bài ${index + 1}`} /><label className="student-product-comment-picker" title="Thêm ảnh hoặc video" aria-label="Thêm ảnh hoặc video"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp,video/mp4" disabled={isBusy} onChange={(event) => { chooseCommentFile(post.id, event.target.files?.[0]); event.currentTarget.value = '' }} /><svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><rect x="2.5" y="4" width="19" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" /><circle cx="8" cy="9" r="1.5" fill="currentColor" /><path d="m4 17 5-5 3.5 3 2.5-2 5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></label><button type="button" disabled={isBusy || (!(commentDrafts[post.id] ?? '').trim() && !commentFiles[post.id])} onClick={() => void sendComment(post)}>{isBusy ? 'Đang gửi...' : 'Gửi'}</button></div>{commentFiles[post.id] && <CommentAttachmentPreview file={commentFiles[post.id]!} onRemove={() => setCommentFiles((current) => { const next = { ...current }; delete next[post.id]; return next })} />}{commentErrors[post.id] && <p className="student-product-comment-error" role="alert">{commentErrors[post.id]}</p>}</div>}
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
    {zoomedImage && createPortal(<div className="student-product-media-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setZoomedImage(null) }}>
      <section className="student-product-media-dialog" role="dialog" aria-modal="true" aria-label={'Xem lớn ' + zoomedImage.name}>
        <header><strong>{zoomedImage.name}</strong><div><button type="button" aria-label="Thu nhỏ hình" disabled={imageScale <= .5} onClick={() => setImageScale((scale) => Math.max(.5, scale - .25))}>−</button><span>{Math.round(imageScale * 100)}%</span><button type="button" aria-label="Phóng to hình" disabled={imageScale >= 3} onClick={() => setImageScale((scale) => Math.min(3, scale + .25))}>+</button><button type="button" aria-label="Đóng hình phóng to" onClick={() => setZoomedImage(null)}>×</button></div></header>
        <div className="student-product-media-stage"><img src={zoomedImage.url} alt={zoomedImage.name} style={{ width: `${imageScale * 100}%`, maxHeight: imageScale <= 1 ? '100%' : 'none' }} /></div>
      </section>
    </div>, document.body)}
  </section>
}

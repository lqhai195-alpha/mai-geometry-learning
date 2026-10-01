'use client'

import { useEffect, useState } from 'react'

type ShowcaseItem = {
  activityTitle: string
  submissionId: string
  attemptNumber: number
  assets: Array<{ id: string; kind: 'image' | 'video'; fileName: string; url: string }>
  note: string | null
  comments: Array<{ id: string; authorName: string; body: string }>
}

export function StudentProductShowcase({ lessonKey, assignmentId, viewerMode }: { lessonKey: string; assignmentId?: string | null; viewerMode: boolean }) {
  const [items, setItems] = useState<ShowcaseItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const query = assignmentId ? `?assignmentId=${encodeURIComponent(assignmentId)}` : ''
        const response = await fetch(`/api/practical/lessons/${encodeURIComponent(lessonKey)}${query}`, { cache: 'no-store' })
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.error ?? 'Chưa tải được sản phẩm của em.')
        const activities = Array.isArray(data.activities) ? data.activities : []
        const collected: ShowcaseItem[] = []
        for (const activity of activities) {
          if (activity.activityKey !== 'creative_build') continue
          if (!activity.submission?.id) continue
          const detailResponse = await fetch(`/api/practical/submissions/${activity.submission.id}`, { cache: 'no-store' })
          if (!detailResponse.ok) throw new Error('Chưa tải được bài nộp của em.')
          const detail = await detailResponse.json().catch(() => ({}))
          const latestAttempt = Array.isArray(detail.attempts) ? detail.attempts[0] : null
          if (!latestAttempt) continue
          collected.push({
            activityTitle: activity.title,
            submissionId: activity.submission.id,
            attemptNumber: latestAttempt.attemptNumber,
            assets: (detail.assets ?? []).filter((asset: { attemptId: string }) => asset.attemptId === latestAttempt.id),
            note: latestAttempt.studentNote ?? null,
            comments: (detail.comments ?? []).filter((comment: { attemptId: string }) => comment.attemptId === latestAttempt.id),
          })
        }
        if (!cancelled) setItems(collected)
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Chưa tải được sản phẩm của em.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [assignmentId, lessonKey])

  return <section className="student-product-showcase" aria-labelledby="student-product-showcase-title">
    <header>
      <div><span>Bài nộp riêng tư</span><h3 id="student-product-showcase-title">Sản phẩm sáng tạo của em</h3><p>Chỉ em và người phụ trách được xem bài nộp này.</p></div>
      <strong>{items.length} sản phẩm</strong>
    </header>
    {viewerMode && <p className="student-product-showcase-note">Bản xem trước không hiển thị bài nộp riêng tư của học sinh.</p>}
    {loading && <div className="student-product-showcase-empty"><strong>Đang tải bài nộp của em...</strong></div>}
    {!loading && error && <div className="student-product-showcase-empty"><strong>Chưa mở được bài nộp</strong><p>{error}</p></div>}
    {!loading && !error && items.length === 0 && <div className="student-product-showcase-empty"><strong>Em chưa có sản phẩm đã nộp</strong><p>Sau khi nộp sản phẩm thực tế, bài của em sẽ xuất hiện ở đây.</p></div>}
    {!loading && !error && items.length > 0 && <div className="student-product-showcase-grid">{items.map((item) => <article key={item.submissionId}><header><div><span>Sản phẩm thực tế</span><h4>{item.activityTitle}</h4></div><small>Lần {item.attemptNumber}</small></header>{item.assets.length > 0 && <div className="student-product-showcase-media">{item.assets.map((asset) => asset.kind === 'video' ? <video key={asset.id} controls preload="metadata" src={asset.url} /> : <img key={asset.id} src={asset.url} alt={asset.fileName} loading="lazy" />)}</div>}{item.note && <p className="student-product-showcase-caption">{item.note}</p>}{item.comments.length > 0 && <div className="student-product-showcase-comments">{item.comments.map((comment) => <p key={comment.id}><b>{comment.authorName}</b><span>{comment.body}</span></p>)}</div>}</article>)}</div>}
  </section>
}

'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { MANAGEMENT_LESSON_OPTIONS } from './managementWorkspaceModels'

type Assignment = {
  id: string
  classroomId: string
  title: string
  shapeKey: string
  instructions: string | null
  dueAt: number | null
  status: string
  completedCount: number
  students: Array<{ id: string; name: string; percent: number; status: string }>
}

export function ClassroomLessonAssignments({ classroom }: { classroom: { id: string; gradeLevel: number; status: string } }) {
  const options = MANAGEMENT_LESSON_OPTIONS.filter((lesson) => lesson.grade === classroom.gradeLevel)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [shapeKey, setShapeKey] = useState(options[0]?.key ?? '')
  const [title, setTitle] = useState(options[0]?.label ?? '')
  const [instructions, setInstructions] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function loadAssignments() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/assignments', { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được bài học đã giao.')
      setAssignments((data.assignments ?? []).filter((assignment: Assignment) => assignment.classroomId === classroom.id))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được bài học đã giao.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadAssignments() }, [classroom.id])

  async function createAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const response = await fetch('/api/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classroomId: classroom.id, shapeKey, title, instructions, dueAt: dueAt ? Math.floor(new Date(dueAt).getTime() / 1000) : null }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa giao được bài học.')
      setInstructions('')
      setDueAt('')
      setNotice(`Đã giao bài ${title} cho lớp.`)
      await loadAssignments()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa giao được bài học.')
    } finally {
      setBusy(false)
    }
  }

  async function changeStatus(assignment: Assignment, status: 'published' | 'archived') {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const response = await fetch(`/api/assignments/${assignment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa cập nhật được bài giao.')
      setNotice(status === 'archived' ? 'Đã ẩn bài giao khỏi trang học sinh.' : 'Đã mở lại bài giao cho lớp.')
      await loadAssignments()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa cập nhật được bài giao.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="management-lesson-assignments">
    <header><span>Bài học được giao</span><h2>Giao bài và theo dõi tiến độ</h2><p>Học sinh mở bài từ trang chủ. Trạng thái hoàn thành được tính khi học xong bài; bài kiểm tra vẫn quản lý ở tab riêng.</p></header>
    {classroom.status === 'active' && <form onSubmit={(event) => void createAssignment(event)}>
      <label><span>Bài học</span><select value={shapeKey} onChange={(event) => { const next = options.find((option) => option.key === event.target.value); setShapeKey(event.target.value); if (next) setTitle(next.label) }} required>{options.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}</select></label>
      <label><span>Tên bài giao</span><input value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={160} required /></label>
      <label><span>Hạn hoàn thành (tùy chọn)</span><input type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} /></label>
      <label className="is-wide"><span>Hướng dẫn (tùy chọn)</span><textarea value={instructions} onChange={(event) => setInstructions(event.target.value)} maxLength={1000} rows={2} placeholder="Ví dụ: Chú ý bước khai triển hình." /></label>
      <button type="submit" disabled={busy || !shapeKey || title.trim().length < 3}>{busy ? 'Đang xử lý...' : 'Giao bài học'}</button>
    </form>}
    {notice && <p role="status" className="management-inline-notice">{notice}</p>}
    {error && <p role="alert" className="management-inline-error">{error}<button type="button" onClick={() => void loadAssignments()}>Thử lại</button></p>}
    {loading ? <div className="management-list-skeleton"><i /><i /><i /></div> : <div className="management-lesson-assignment-list">
      {assignments.map((assignment) => <article key={assignment.id}>
        <div><span>{MANAGEMENT_LESSON_OPTIONS.find((lesson) => lesson.key === assignment.shapeKey)?.label ?? assignment.shapeKey} · {assignment.status === 'published' ? 'Đang giao' : 'Đã ẩn'}</span><h3>{assignment.title}</h3>{assignment.instructions && <p>{assignment.instructions}</p>}<small>{assignment.dueAt ? `Hạn: ${new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(assignment.dueAt * 1000))}` : 'Không đặt hạn'}</small></div>
        <strong>{assignment.completedCount}/{assignment.students.length} đã hoàn thành</strong>
        <button type="button" disabled={busy || (assignment.status === 'archived' && classroom.status !== 'active')} onClick={() => void changeStatus(assignment, assignment.status === 'published' ? 'archived' : 'published')}>{assignment.status === 'published' ? 'Ẩn bài giao' : 'Mở lại'}</button>
        <details><summary>Xem tiến độ từng học sinh</summary><ul>{assignment.students.map((student) => <li key={student.id}><span>{student.name}</span><span>{student.status === 'completed' ? 'Hoàn thành' : student.status === 'in_progress' ? `Đang học · ${student.percent}%` : 'Chưa bắt đầu'}</span></li>)}{assignment.students.length === 0 && <li>Chưa có học sinh trong lớp.</li>}</ul></details>
      </article>)}
      {assignments.length === 0 && <div className="management-empty-state"><strong>Chưa giao bài học nào</strong><p>{classroom.status === 'active' ? 'Chọn một bài trong chương trình của khối lớp để giao cho học sinh.' : 'Chỉ lớp đang hoạt động mới có thể nhận bài giao mới.'}</p></div>}
    </div>}
  </section>
}

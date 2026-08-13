'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { LearningDashboardData } from '@/modules/classroom/domain/models'
import type { CoreLessonSummary } from '@/modules/curriculum/domain/lesson'

type ClassroomOption = { id: string; name: string }

function formatDueAt(value: number | null): string {
  if (!value) return 'Không giới hạn'
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    .format(new Date(value * 1000))
}

function formatShapeKey(value: string): string {
  const names: Record<string, string> = {
    rectangular_prism: 'Hình hộp chữ nhật',
    cube: 'Hình lập phương',
    triangular_prism: 'Lăng trụ đứng tam giác',
    quadrilateral_prism: 'Lăng trụ đứng tứ giác',
    triangular_pyramid: 'Chóp tam giác đều',
    square_pyramid: 'Chóp tứ giác đều',
    cylinder: 'Hình trụ',
    cone: 'Hình nón',
    sphere: 'Hình cầu',
  }
  return names[value] ?? value.replaceAll('_', ' ')
}

export function LearningDashboard() {
  const [dashboard, setDashboard] = useState<LearningDashboardData | null>(null)
  const [lessons, setLessons] = useState<CoreLessonSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [classroomName, setClassroomName] = useState('')
  const [studentEmail, setStudentEmail] = useState('')
  const [selectedClassroomId, setSelectedClassroomId] = useState('')
  const [assignmentTitle, setAssignmentTitle] = useState('')
  const [assignmentShape, setAssignmentShape] = useState('cube')
  const [assignmentInstructions, setAssignmentInstructions] = useState('')
  const [assignmentDueAt, setAssignmentDueAt] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [response, curriculumResponse] = await Promise.all([
        fetch('/api/dashboard', { cache: 'no-store' }),
        fetch('/api/curriculum/lessons', { cache: 'no-store' }),
      ])
      const [data, curriculumData] = await Promise.all([response.json(), curriculumResponse.json()])
      if (!response.ok) throw new Error(data.error ?? 'Không tải được tổng quan học tập.')
      if (!curriculumResponse.ok) throw new Error(curriculumData.error ?? 'Không tải được thư viện bài học.')
      setDashboard(data.dashboard)
      setLessons(curriculumData.lessons ?? [])
      setSelectedClassroomId((current) => current || data.dashboard.classrooms[0]?.id || '')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được tổng quan học tập.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const classroomOptions = useMemo<ClassroomOption[]>(
    () => dashboard?.classrooms.map(({ id, name }) => ({ id, name })) ?? [],
    [dashboard],
  )

  async function requestJson(url: string, body: unknown) {
    const response = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error ?? 'Không lưu được thay đổi.')
    return data
  }

  async function createClassroom(event: FormEvent) {
    event.preventDefault()
    setSaving(true); setMessage(null)
    try {
      await requestJson('/api/classrooms', { name: classroomName })
      setClassroomName(''); setMessage('Đã tạo lớp.'); await load()
    } catch (reason) { setMessage(reason instanceof Error ? reason.message : 'Không tạo được lớp.') }
    finally { setSaving(false) }
  }

  async function addStudent(event: FormEvent) {
    event.preventDefault()
    if (!selectedClassroomId) return
    setSaving(true); setMessage(null)
    try {
      await requestJson(`/api/classrooms/${selectedClassroomId}/students`, { email: studentEmail })
      setStudentEmail(''); setMessage('Đã thêm học sinh vào lớp.'); await load()
    } catch (reason) { setMessage(reason instanceof Error ? reason.message : 'Không thêm được học sinh.') }
    finally { setSaving(false) }
  }

  async function createAssignment(event: FormEvent) {
    event.preventDefault()
    if (!selectedClassroomId) return
    setSaving(true); setMessage(null)
    try {
      await requestJson('/api/assignments', {
        classroomId: selectedClassroomId,
        title: assignmentTitle,
        shapeKey: assignmentShape,
        instructions: assignmentInstructions || null,
        dueAt: assignmentDueAt ? Math.floor(new Date(assignmentDueAt).getTime() / 1000) : null,
      })
      setAssignmentTitle(''); setAssignmentInstructions(''); setAssignmentDueAt('')
      setMessage('Đã giao bài cho lớp.'); await load()
    } catch (reason) { setMessage(reason instanceof Error ? reason.message : 'Không giao được bài.') }
    finally { setSaving(false) }
  }

  if (loading) {
    return <main id="main-content" className="dashboard-shell"><div className="dashboard-loading">Đang chuẩn bị không gian học tập...</div></main>
  }
  if (error || !dashboard) {
    return <main id="main-content" className="dashboard-shell"><div className="dashboard-error">{error ?? 'Không có dữ liệu.'}<button onClick={() => void load()}>Thử lại</button></div></main>
  }

  const isTeacher = dashboard.role === 'teacher'
  const isPreview = dashboard.role === 'preview'
  const headline = isTeacher ? 'Tổ chức lớp học từ một điểm nhìn.' : `Chào ${dashboard.name}, mình học tiếp nhé.`

  return (
    <main id="main-content" className="dashboard-shell">
      <section className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <p className="dashboard-kicker">{isTeacher ? 'Không gian giáo viên' : isPreview ? 'Không gian học sinh · dữ liệu minh họa' : 'Không gian học sinh'}</p>
          <h1>{headline}</h1>
          <p>
            {isTeacher
              ? 'Theo dõi lớp, giao bài và nhận ra học sinh cần hỗ trợ mà không lẫn dữ liệu giữa các giáo viên.'
              : 'Bài cần làm, tiến độ và phần cần ôn được đặt ngay ở đầu — không phải tìm trong một thư viện dài.'}
          </p>
        </div>
        <a className="dashboard-primary-action" href={!isTeacher && dashboard.resume ? dashboard.resume.href : '/learn'}>
          <span>{isTeacher ? 'Mở phòng học 3D' : 'Tiếp tục bài học'}</span><b aria-hidden="true">↗</b>
        </a>
      </section>

      <section className="dashboard-stats" aria-label="Chỉ số tổng quan">
        {dashboard.stats.map((stat, index) => (
          <article key={stat.label} className={`dashboard-stat dashboard-stat-${index + 1}`}>
            <p>{stat.label}</p><strong>{stat.value}</strong><span>{stat.note}</span>
          </article>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="dashboard-focus">
          <div className="dashboard-section-heading">
            <div><p>{isTeacher ? 'Bài đang mở' : 'Việc cần làm tiếp'}</p><h2>{isTeacher ? 'Bài giao gần đây' : 'Ưu tiên theo hạn nộp'}</h2></div>
            <span>{dashboard.assignments.length} bài</span>
          </div>
          <div className="assignment-stack">
            {dashboard.assignments.length === 0 ? (
              <div className="dashboard-empty"><b>Chưa có bài giao.</b><span>{isTeacher ? 'Tạo lớp và giao bài đầu tiên ở khu vực bên cạnh.' : 'Khi giáo viên giao bài, em sẽ thấy tại đây.'}</span></div>
            ) : dashboard.assignments.map((assignment) => (
              <article key={assignment.id} className={assignment.completed ? 'assignment-row is-complete' : 'assignment-row'}>
                <div className="assignment-index">{assignment.completed ? '✓' : String(dashboard.assignments.indexOf(assignment) + 1).padStart(2, '0')}</div>
                <div className="assignment-copy">
                  <p>{assignment.classroomName} · {formatShapeKey(assignment.shapeKey)}</p>
                  <h3>{assignment.title}</h3>
                  <span>{assignment.instructions || 'Học lý thuyết, thao tác với mô hình và làm bài kiểm tra.'}</span>
                </div>
                <div className="assignment-meta"><span>{assignment.completed ? 'Đã hoàn thành' : `Hạn ${formatDueAt(assignment.dueAt)}`}</span><a href={`/learn/${assignment.shapeKey}${assignment.id.startsWith('preview-') ? '' : `?assignment=${assignment.id}`}`}>Mở bài</a></div>
              </article>
            ))}
          </div>
        </section>

        <aside className="dashboard-rail">
          <section className="dashboard-classes">
            <div className="dashboard-section-heading"><div><p>Nhịp lớp học</p><h2>{isTeacher ? 'Các lớp của anh/chị' : 'Lớp đang tham gia'}</h2></div></div>
            {dashboard.classrooms.length === 0 ? <div className="dashboard-empty compact">Chưa có lớp.</div> : dashboard.classrooms.map((classroom) => (
              <article key={classroom.id} className="classroom-line">
                <div><b>{classroom.name}</b><span>{isTeacher ? `${classroom.studentCount} học sinh · ${classroom.assignmentCount} bài` : `${classroom.assignmentCount} bài đang mở`}</span></div>
                <strong>{classroom.averagePercent === null ? '—' : `${classroom.averagePercent}%`}</strong>
              </article>
            ))}
          </section>

          {isTeacher && (
            <section className="dashboard-workbench">
              <div className="dashboard-section-heading"><div><p>Thiết lập nhanh</p><h2>Vận hành lớp</h2></div></div>
              <form onSubmit={createClassroom} className="dashboard-form"><label>Tạo lớp mới<input value={classroomName} onChange={(event) => setClassroomName(event.target.value)} placeholder="Ví dụ: Hình học 8A" required minLength={2} /></label><button disabled={saving}>Tạo lớp</button></form>
              <form onSubmit={addStudent} className="dashboard-form"><label>Thêm học sinh<select value={selectedClassroomId} onChange={(event) => setSelectedClassroomId(event.target.value)} required><option value="">Chọn lớp</option>{classroomOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><input type="email" value={studentEmail} onChange={(event) => setStudentEmail(event.target.value)} placeholder="Email học sinh" required /></label><button disabled={saving || !selectedClassroomId}>Thêm vào lớp</button></form>
              <form onSubmit={createAssignment} className="dashboard-form assignment-form"><label>Giao bài<input value={assignmentTitle} onChange={(event) => setAssignmentTitle(event.target.value)} placeholder="Tên bài học" required minLength={3} /><select value={assignmentShape} onChange={(event) => setAssignmentShape(event.target.value)} required>{lessons.map((lesson) => <option key={lesson.key} value={lesson.key}>{lesson.title}</option>)}</select><textarea value={assignmentInstructions} onChange={(event) => setAssignmentInstructions(event.target.value)} placeholder="Hướng dẫn ngắn" rows={2} /><input type="datetime-local" value={assignmentDueAt} onChange={(event) => setAssignmentDueAt(event.target.value)} /></label><button disabled={saving || !selectedClassroomId || lessons.length === 0}>Giao bài</button></form>
              {message && <p className="dashboard-form-message">{message}</p>}
            </section>
          )}
        </aside>
      </div>

      <section className="dashboard-activity">
        <div className="dashboard-section-heading"><div><p>Dữ liệu gần nhất</p><h2>{isTeacher ? 'Hoạt động của học sinh' : 'Lịch sử làm bài'}</h2></div></div>
        {dashboard.submissions.length === 0 ? <div className="dashboard-empty compact">Chưa có kết quả.</div> : (
          <div className="activity-table" role="table">
            {dashboard.submissions.slice(0, 8).map((submission) => (
              <div className="activity-row" role="row" key={submission.id}>
                <span>{submission.studentName || dashboard.name}</span><b>{formatShapeKey(submission.shapeKey)}</b><time>{new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(submission.createdAt * 1000))}</time><strong>{submission.score}/{submission.total}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

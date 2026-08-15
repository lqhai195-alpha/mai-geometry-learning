'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { normalizeVietnamMobileNumber } from '@/lib/vietnamPhone'

type ManagedTeacher = {
  id: string
  name: string
  username: string
  status: string
  mustChangePassword: boolean
  teacherTitle: 'thay' | 'co' | null
  teacherCode: string | null
  codeStatus: string
  phoneNumber: string | null
  displayPhone: string | null
  studentCount: number
}

type ManagedStudent = {
  id: string
  name: string
  username: string
  status: string
  mustChangePassword: boolean
  teacherId: string | null
  teacherName: string | null
  progress: Array<{ lessonKey: string; percent: number; lastActivityAt: number | null }>
  latestActivityAt: number | null
  completedQuizCount: number
  averageScore10: number | null
  bestScore10: number | null
  latestSubmissionAt: number | null
}

type ManagementOverview = {
  role: 'admin' | 'teacher'
  teachers: ManagedTeacher[]
  students: ManagedStudent[]
}

type StudentDetails = {
  student: {
    id: string
    name: string
    username: string
    teacherName: string | null
  }
  progress: Array<{
    id: string
    lessonKey: string
    contextKey: string
    currentStepId: string
    status: string
    percent: number
    lastActivityAt: number
  }>
  submissions: Array<{
    id: string
    shapeKey: string
    source: string
    score: number
    total: number
    percent: number
    weakTopics: string[]
    createdAt: number
  }>
}

type TemporaryCredential = {
  name: string
  username: string
  password: string
  teacherCode?: string
}

type AdminTab = 'teachers' | 'students'

const LESSON_NAMES: Record<string, string> = {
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

function lessonName(key: string) {
  return LESSON_NAMES[key] ?? key.replaceAll('_', ' ')
}

function formatActivity(timestamp: number | null) {
  if (!timestamp) return 'Chưa có hoạt động'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
    .format(new Date(timestamp * 1000))
}

function formatScore10(value: number | null) {
  if (value === null) return '—'
  return `${value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/10`
}

function progressAverage(student: ManagedStudent) {
  if (student.progress.length === 0) return 0
  return Math.round(student.progress.reduce((sum, item) => sum + item.percent, 0) / student.progress.length)
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8" y="8" width="11" height="11" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </svg>
  )
}

function StudentTable({
  students,
  selectedStudentId,
  details,
  detailsLoading,
  onToggleDetails,
  onResetPassword,
  emptyMessage,
}: {
  students: ManagedStudent[]
  selectedStudentId: string | null
  details: StudentDetails | null
  detailsLoading: boolean
  onToggleDetails: (studentId: string) => void
  onResetPassword: (student: ManagedStudent) => void
  emptyMessage: string
}) {
  return (
    <section className="learning-admin-table" aria-label="Danh sách học sinh">
      <header><span>Học sinh</span><span>Tài khoản / giáo viên</span><span>Lộ trình học</span><span>Kết quả</span><span>Thao tác</span></header>
      {students.map((student) => (
        <article key={student.id}>
          <div data-label="Học sinh"><strong>{student.name}</strong><small>{student.status === 'active' ? 'Đang hoạt động' : student.status}</small></div>
          <div data-label="Tài khoản / giáo viên"><b>@{student.username}</b><small>{student.teacherName ?? 'Chưa gán giáo viên'}</small>{student.mustChangePassword && <small>Cần đổi mật khẩu</small>}</div>
          <div data-label="Lộ trình học"><strong>{progressAverage(student)}%</strong><small>{student.progress.length} bài có tiến trình · {formatActivity(student.latestActivityAt)}</small></div>
          <div data-label="Kết quả"><strong>{formatScore10(student.averageScore10)}</strong><small>{student.completedQuizCount} đề đã hoàn thành · cao nhất {formatScore10(student.bestScore10)}</small></div>
          <div className="learning-admin-actions" data-label="Thao tác">
            <button type="button" className="is-secondary" onClick={() => onToggleDetails(student.id)}>{selectedStudentId === student.id ? 'Đóng chi tiết' : 'Xem chi tiết'}</button>
            <button type="button" onClick={() => onResetPassword(student)}>Reset mật khẩu</button>
          </div>
          {selectedStudentId === student.id && (
            <div className="learning-admin-detail">
              {detailsLoading ? <p>Đang tải chi tiết...</p> : details ? (
                <>
                  <section>
                    <h3>Lộ trình học</h3>
                    {details.progress.length === 0 ? <p>Chưa có tiến trình được lưu.</p> : details.progress.map((item) => (
                      <article key={item.id}><div><strong>{lessonName(item.lessonKey)}</strong><small>{item.contextKey === 'self' ? 'Tự học' : 'Bài được giao'} · bước {item.currentStepId}</small></div><b>{item.percent}%</b><small>{formatActivity(item.lastActivityAt)}</small></article>
                    ))}
                  </section>
                  <section>
                    <h3>Kết quả trắc nghiệm</h3>
                    {details.submissions.length === 0 ? <p>Chưa có bài trắc nghiệm đã nộp.</p> : details.submissions.map((item) => (
                      <article key={item.id}><div><strong>{lessonName(item.shapeKey)}</strong><small>{item.score}/{item.total} điểm · {item.weakTopics.length > 0 ? `Cần ôn: ${item.weakTopics.join(', ')}` : 'Không có chủ đề yếu'}</small></div><b>{item.percent}%</b><small>{formatActivity(item.createdAt)}</small></article>
                    ))}
                  </section>
                </>
              ) : <p>Không có dữ liệu chi tiết.</p>}
            </div>
          )}
        </article>
      ))}
      {students.length === 0 && <p>{emptyMessage}</p>}
    </section>
  )
}

export function LearningAdminDashboard({ initialRole }: { initialRole: 'admin' | 'teacher' }) {
  const [overview, setOverview] = useState<ManagementOverview | null>(null)
  const [activeTab, setActiveTab] = useState<AdminTab>(initialRole === 'admin' ? 'teachers' : 'students')
  const [teacherTitle, setTeacherTitle] = useState<'thay' | 'co'>('co')
  const [teacherName, setTeacherName] = useState('')
  const [teacherUsername, setTeacherUsername] = useState('')
  const [teacherPhoneNumber, setTeacherPhoneNumber] = useState('')
  const [loading, setLoading] = useState(true)
  const [creatingTeacher, setCreatingTeacher] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [temporaryCredential, setTemporaryCredential] = useState<TemporaryCredential | null>(null)
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [details, setDetails] = useState<StudentDetails | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  async function loadOverview() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/management/overview', { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không tải được dữ liệu quản lý.')
      setOverview(data.overview)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu quản lý.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadOverview() }, [])

  async function createTeacher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (teacherName.trim().length < 2 || teacherUsername.trim().length < 3 || !normalizeVietnamMobileNumber(teacherPhoneNumber)) return
    setCreatingTeacher(true)
    setError(null)
    try {
      const response = await fetch('/api/management/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: teacherName, username: teacherUsername, teacherTitle, phoneNumber: teacherPhoneNumber }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không tạo được tài khoản giáo viên.')
      setTemporaryCredential({
        name: data.teacher.name,
        username: data.teacher.username,
        password: data.temporaryPassword,
        teacherCode: data.teacher.teacherCode,
      })
      setTeacherName('')
      setTeacherUsername('')
      setTeacherPhoneNumber('')
      await loadOverview()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tạo được tài khoản giáo viên.')
    } finally {
      setCreatingTeacher(false)
    }
  }

  async function resetPassword(user: { id: string; name: string; username: string }) {
    if (!window.confirm(`Đặt lại mật khẩu cho ${user.name} (@${user.username})?`)) return
    setError(null)
    const response = await fetch(`/api/management/users/${user.id}/reset-password`, { method: 'POST' })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      setError(data.error ?? 'Không đặt lại được mật khẩu.')
      return
    }
    setTemporaryCredential({ name: user.name, username: user.username, password: data.temporaryPassword })
    await loadOverview()
  }

  async function copyCode(code: string, key: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(key)
      window.setTimeout(() => setCopiedCode((current) => current === key ? null : current), 1_800)
    } catch {
      setError('Không sao chép được mã. Anh/chị có thể chọn mã và sao chép thủ công.')
    }
  }

  async function toggleStudentDetails(studentId: string) {
    if (selectedStudentId === studentId) {
      setSelectedStudentId(null)
      setDetails(null)
      return
    }
    setSelectedStudentId(studentId)
    setDetails(null)
    setDetailsLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/management/students/${studentId}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không tải được chi tiết học sinh.')
      setDetails(data.details)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được chi tiết học sinh.')
    } finally {
      setDetailsLoading(false)
    }
  }

  function changeTab(tab: AdminTab) {
    setActiveTab(tab)
    setSelectedTeacherId(null)
    setSelectedStudentId(null)
    setDetails(null)
  }

  function selectTeacher(teacherId: string | null) {
    setSelectedTeacherId(teacherId)
    setSelectedStudentId(null)
    setDetails(null)
  }

  const students = overview?.students ?? []
  const teachers = overview?.teachers ?? []
  const activeRole = overview?.role ?? initialRole
  const selectedTeacher = teachers.find((teacher) => teacher.id === selectedTeacherId) ?? null
  const selectedTeacherStudents = selectedTeacher
    ? students.filter((student) => student.teacherId === selectedTeacher.id)
    : []
  const studentsWithScores = students.filter((student) => student.averageScore10 !== null)
  const averageScore10 = studentsWithScores.length > 0
    ? Math.round(studentsWithScores.reduce((sum, student) => sum + (student.averageScore10 ?? 0), 0) / studentsWithScores.length * 10) / 10
    : null
  const totalCompletedQuizzes = students.reduce((sum, student) => sum + student.completedQuizCount, 0)
  const teacherPhoneIsValid = Boolean(normalizeVietnamMobileNumber(teacherPhoneNumber))

  return (
    <main id="main-content" className="learning-admin-shell">
      <header className="learning-admin-heading">
        <div>
          <span>{activeRole === 'teacher' ? 'Không gian giáo viên' : 'Quản trị hệ thống'}</span>
          <h1>{activeRole === 'teacher' ? 'Học sinh của tôi' : 'Tài khoản và học tập'}</h1>
        </div>
        <a href="/dashboard">Trở lại không gian chung</a>
      </header>

      <section className="learning-admin-stats">
        {activeRole === 'admin' ? (
          <>
            <div><span>Giáo viên</span><strong>{teachers.length}</strong><small>Tài khoản giáo viên trong hệ thống</small></div>
            <div><span>Học sinh</span><strong>{students.length}</strong><small>Toàn bộ tài khoản học sinh</small></div>
            <div><span>Điểm luyện tập trung bình</span><strong>{formatScore10(averageScore10)}</strong><small>Lần làm gần nhất của mỗi đề</small></div>
          </>
        ) : (
          <>
            <div><span>Học sinh đang quản lý</span><strong>{students.length}</strong><small>Thuộc mã giáo viên của tài khoản này</small></div>
            <div><span>Đề đã hoàn thành</span><strong>{totalCompletedQuizzes}</strong><small>Không tính trùng các lần làm lại</small></div>
            <div><span>Điểm luyện tập trung bình</span><strong>{formatScore10(averageScore10)}</strong><small>Lần làm gần nhất của mỗi đề</small></div>
          </>
        )}
      </section>

      {activeRole === 'admin' && (
        <nav className="learning-admin-tabs" aria-label="Nhóm tài khoản">
          <button type="button" className={activeTab === 'teachers' ? 'is-active' : ''} aria-pressed={activeTab === 'teachers'} onClick={() => changeTab('teachers')}><span>Giáo viên</span><b>{teachers.length}</b></button>
          <button type="button" className={activeTab === 'students' ? 'is-active' : ''} aria-pressed={activeTab === 'students'} onClick={() => changeTab('students')}><span>Học sinh</span><b>{students.length}</b></button>
        </nav>
      )}

      {temporaryCredential && (
        <section className="learning-admin-temp-password" role="alert">
          <div><span>Thông tin tạm của {temporaryCredential.name}</span><strong>{temporaryCredential.password}</strong></div>
          <p>Tên đăng nhập: <b>@{temporaryCredential.username}</b>{temporaryCredential.teacherCode ? <> · Mã giáo viên: <b>{temporaryCredential.teacherCode}</b></> : null}. Mật khẩu hết hạn sau 24 giờ và phải đổi ở lần đăng nhập đầu tiên.</p>
          <button type="button" onClick={() => setTemporaryCredential(null)}>Đã ghi lại</button>
        </section>
      )}

      {error && <p className="learning-admin-error" role="alert">{error}</p>}
      {loading ? <p className="learning-admin-loading">Đang tải dữ liệu...</p> : (
        <>
          {activeRole === 'admin' && activeTab === 'teachers' && !selectedTeacher && (
            <>
              <section className="learning-admin-teacher-create" aria-labelledby="teacher-create-title">
                <div><span>Tài khoản giáo viên</span><h2 id="teacher-create-title">Tạo giáo viên mới</h2><p>Mỗi giáo viên nhận một mã gồm 4 số để học sinh đăng ký đúng người phụ trách.</p></div>
                <form className="learning-admin-teacher-form" onSubmit={createTeacher}>
                  <label><span>Xưng hô</span><select value={teacherTitle} onChange={(event) => setTeacherTitle(event.target.value as 'thay' | 'co')}><option value="co">Cô</option><option value="thay">Thầy</option></select></label>
                  <label><span>Họ và tên</span><input value={teacherName} onChange={(event) => setTeacherName(event.target.value)} placeholder="Ví dụ: Phan Thị Mai" autoComplete="name" /></label>
                  <label><span>Tên đăng nhập</span><input value={teacherUsername} onChange={(event) => setTeacherUsername(event.target.value.toLowerCase())} placeholder="Ví dụ: mai.hinhhoc" autoCapitalize="none" autoComplete="off" /></label>
                  <label><span>Số điện thoại liên hệ</span><input value={teacherPhoneNumber} onChange={(event) => setTeacherPhoneNumber(event.target.value)} placeholder="Ví dụ: 0901 234 567" inputMode="tel" autoComplete="tel" aria-invalid={teacherPhoneNumber.length > 0 && !teacherPhoneIsValid} /><small>Học sinh do giáo viên quản lý sẽ dùng số này để gọi hoặc nhắn Zalo.</small></label>
                  <button type="submit" disabled={creatingTeacher || teacherName.trim().length < 2 || teacherUsername.trim().length < 3 || !teacherPhoneIsValid}>{creatingTeacher ? 'Đang tạo...' : 'Tạo giáo viên'}</button>
                </form>
              </section>

              <section className="learning-admin-teacher-table" aria-label="Danh sách giáo viên">
                <header><span>Giáo viên</span><span>Tài khoản / liên hệ</span><span>Mã giáo viên</span><span>Học sinh</span><span>Thao tác</span></header>
                {teachers.map((teacher) => (
                  <article key={teacher.id} onClick={() => selectTeacher(teacher.id)}>
                    <div data-label="Giáo viên"><span className="learning-admin-teacher-avatar" aria-hidden="true">{teacher.name.slice(0, 1)}</span><div><strong>{teacher.name}</strong><small>{teacher.status === 'active' ? 'Đang hoạt động' : teacher.status}</small></div></div>
                    <div data-label="Tài khoản / liên hệ"><b>@{teacher.username}</b><small>{teacher.displayPhone ?? 'Chưa cập nhật số liên hệ'}</small>{teacher.mustChangePassword && <small>Cần đổi mật khẩu</small>}</div>
                    <div className="learning-admin-code-cell" data-label="Mã giáo viên"><code>{teacher.teacherCode ?? '—'}</code>{teacher.teacherCode && <button type="button" className="learning-admin-copy" aria-label={`Sao chép mã giáo viên ${teacher.teacherCode}`} onClick={(event) => { event.stopPropagation(); void copyCode(teacher.teacherCode!, teacher.id) }}><CopyIcon /><span>{copiedCode === teacher.id ? 'Đã sao chép' : 'Sao chép'}</span></button>}</div>
                    <div data-label="Học sinh"><strong>{teacher.studentCount}</strong><small>tài khoản</small></div>
                    <div className="learning-admin-teacher-actions" data-label="Thao tác"><button type="button" className="is-secondary" onClick={(event) => { event.stopPropagation(); selectTeacher(teacher.id) }}>Xem học sinh</button><button type="button" onClick={(event) => { event.stopPropagation(); void resetPassword(teacher) }}>Reset mật khẩu</button></div>
                  </article>
                ))}
                {teachers.length === 0 && <p>Chưa có tài khoản giáo viên.</p>}
              </section>
            </>
          )}

          {activeRole === 'admin' && activeTab === 'teachers' && selectedTeacher && (
            <section className="learning-admin-teacher-detail-view">
              <header>
                <button type="button" className="learning-admin-back" onClick={() => selectTeacher(null)}>← Danh sách giáo viên</button>
                <div><span>Học sinh do giáo viên quản lý</span><h2>{selectedTeacher.name}</h2><p>@{selectedTeacher.username} · {selectedTeacher.displayPhone ?? 'Chưa có số liên hệ'} · {selectedTeacherStudents.length} học sinh</p></div>
                <div className="learning-admin-teacher-code"><small>Mã giáo viên</small><code>{selectedTeacher.teacherCode ?? '—'}</code>{selectedTeacher.teacherCode && <button type="button" className="learning-admin-copy" onClick={() => void copyCode(selectedTeacher.teacherCode!, `detail-${selectedTeacher.id}`)}><CopyIcon /><span>{copiedCode === `detail-${selectedTeacher.id}` ? 'Đã sao chép' : 'Sao chép mã'}</span></button>}</div>
              </header>
              <StudentTable students={selectedTeacherStudents} selectedStudentId={selectedStudentId} details={details} detailsLoading={detailsLoading} onToggleDetails={(studentId) => void toggleStudentDetails(studentId)} onResetPassword={(student) => void resetPassword(student)} emptyMessage={`Chưa có học sinh đăng ký bằng mã của ${selectedTeacher.name}.`} />
            </section>
          )}

          {activeRole === 'admin' && activeTab === 'students' && (
            <StudentTable students={students} selectedStudentId={selectedStudentId} details={details} detailsLoading={detailsLoading} onToggleDetails={(studentId) => void toggleStudentDetails(studentId)} onResetPassword={(student) => void resetPassword(student)} emptyMessage="Chưa có tài khoản học sinh trong hệ thống." />
          )}

          {activeRole === 'teacher' && (
            <>
              <section className="learning-admin-own-code" aria-label="Mã giáo viên của tôi">
                <div><span>Mã đăng ký học sinh</span><h2>Mã giáo viên của tôi</h2><p>Gửi 4 số này cho học sinh khi các em tạo tài khoản.</p></div>
                {teachers[0]?.teacherCode ? <div><code>{teachers[0].teacherCode}</code><button type="button" className="learning-admin-copy" onClick={() => void copyCode(teachers[0]!.teacherCode!, 'own-code')}><CopyIcon /><span>{copiedCode === 'own-code' ? 'Đã sao chép' : 'Sao chép mã'}</span></button></div> : <strong>Liên hệ quản trị viên để được cấp mã.</strong>}
              </section>
              <StudentTable students={students} selectedStudentId={selectedStudentId} details={details} detailsLoading={detailsLoading} onToggleDetails={(studentId) => void toggleStudentDetails(studentId)} onResetPassword={(student) => void resetPassword(student)} emptyMessage="Chưa có học sinh đăng ký bằng mã giáo viên của tài khoản này." />
            </>
          )}
        </>
      )}
    </main>
  )
}

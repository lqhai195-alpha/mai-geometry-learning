'use client'

import { useEffect, useMemo, useState } from 'react'
import type { ManagedClassroom, ManagedStudent, ManagedTeacher } from './managementModels'
import { formatActivity, formatScore10, progressAverage } from './managementFormatting'

type SupportCategory = 'all' | 'low' | 'idle' | 'not_started'

function supportCategoryFor(student: ManagedStudent, sevenDaysAgo: number): Exclude<SupportCategory, 'all'> | null {
  if (student.averageScore10 !== null && student.averageScore10 < 5) return 'low'
  if (student.latestActivityAt !== null && student.latestActivityAt < sevenDaysAgo) return 'idle'
  if (student.progress.length === 0 && student.completedQuizCount === 0) return 'not_started'
  return null
}

const SUPPORT_LABELS = { low: 'Kết quả dưới 5', idle: 'Lâu chưa hoạt động', not_started: 'Chưa bắt đầu học' } as const

function OverviewClassFilter({ label, classrooms, includeUnassigned, value, onChange }: {
  label: string
  classrooms: ManagedClassroom[]
  includeUnassigned: boolean
  value: string
  onChange: (value: string) => void
}) {
  return <nav className="management-overview-class-filter" aria-label={label}>
    <button type="button" aria-pressed={value === 'all'} className={value === 'all' ? 'is-active' : ''} onClick={() => onChange('all')}>Tất cả</button>
    {classrooms.map((classroom) => <button type="button" key={classroom.id} aria-pressed={value === classroom.id} className={value === classroom.id ? 'is-active' : ''} onClick={() => onChange(classroom.id)}>{classroom.name}</button>)}
    {includeUnassigned && <button type="button" aria-pressed={value === 'unassigned'} className={value === 'unassigned' ? 'is-active' : ''} onClick={() => onChange('unassigned')}>Chưa xếp lớp</button>}
  </nav>
}

function OverviewAdminScopeFilter({
  label,
  teachers,
  classrooms,
  includeUnassigned,
  teacherId,
  classroomId,
  onTeacherChange,
  onClassroomChange,
}: {
  label: string
  teachers: ManagedTeacher[]
  classrooms: ManagedClassroom[]
  includeUnassigned: boolean
  teacherId: string
  classroomId: string
  onTeacherChange: (value: string) => void
  onClassroomChange: (value: string) => void
}) {
  const scopedClassrooms = teacherId === 'all'
    ? classrooms
    : classrooms.filter((classroom) => classroom.currentTeacherId === teacherId)

  return <div className="management-overview-scope-filter" aria-label={label}>
    <label>
      <span>Giáo viên</span>
      <select value={teacherId} onChange={(event) => onTeacherChange(event.target.value)}>
        <option value="all">Tất cả</option>
        {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
      </select>
    </label>
    <label>
      <span>Lớp</span>
      <select value={classroomId} onChange={(event) => onClassroomChange(event.target.value)}>
        <option value="all">Tất cả</option>
        {scopedClassrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}
        {includeUnassigned && <option value="unassigned">Chưa xếp lớp</option>}
      </select>
    </label>
  </div>
}

export function ManagementOverviewPanel({ role, teachers, students, classrooms, pendingPracticalCount, onViewStudent }: { role: 'admin' | 'teacher'; teachers: ManagedTeacher[]; students: ManagedStudent[]; classrooms: ManagedClassroom[]; pendingPracticalCount: number; onViewStudent: (studentId: string) => void }) {
  const [supportTeacherId, setSupportTeacherId] = useState('all')
  const [supportClassroomId, setSupportClassroomId] = useState('all')
  const [activityTeacherId, setActivityTeacherId] = useState('all')
  const [activityClassroomId, setActivityClassroomId] = useState('all')
  const [supportCategory, setSupportCategory] = useState<SupportCategory>('all')
  const activeStudents = useMemo(() => students.filter((student) => student.status === 'active'), [students])
  const activeTeachers = useMemo(() => teachers.filter((teacher) => teacher.status === 'active' && teacher.codeStatus === 'active'), [teachers])
  const visibleClassrooms = useMemo(() => classrooms.filter((classroom) => classroom.status === 'active'), [classrooms])
  const supportClassrooms = useMemo(() => supportTeacherId === 'all'
    ? visibleClassrooms
    : visibleClassrooms.filter((classroom) => classroom.currentTeacherId === supportTeacherId), [supportTeacherId, visibleClassrooms])
  const activityClassrooms = useMemo(() => activityTeacherId === 'all'
    ? visibleClassrooms
    : visibleClassrooms.filter((classroom) => classroom.currentTeacherId === activityTeacherId), [activityTeacherId, visibleClassrooms])
  const supportHasUnassignedStudents = activeStudents.some((student) => !student.classroom && (supportTeacherId === 'all' || student.teacherId === supportTeacherId))
  const activityHasUnassignedStudents = activeStudents.some((student) => !student.classroom && (activityTeacherId === 'all' || student.teacherId === activityTeacherId))
  const activeTeacherIds = useMemo(() => new Set(activeTeachers.map((teacher) => teacher.id)), [activeTeachers])
  const supportClassroomIds = useMemo(() => new Set(supportClassrooms.map((classroom) => classroom.id)), [supportClassrooms])
  const activityClassroomIds = useMemo(() => new Set(activityClassrooms.map((classroom) => classroom.id)), [activityClassrooms])
  useEffect(() => {
    if (supportTeacherId !== 'all' && !activeTeacherIds.has(supportTeacherId)) setSupportTeacherId('all')
    if (activityTeacherId !== 'all' && !activeTeacherIds.has(activityTeacherId)) setActivityTeacherId('all')
    if (supportClassroomId !== 'all' && supportClassroomId !== 'unassigned' && !supportClassroomIds.has(supportClassroomId)) setSupportClassroomId('all')
    if (activityClassroomId !== 'all' && activityClassroomId !== 'unassigned' && !activityClassroomIds.has(activityClassroomId)) setActivityClassroomId('all')
  }, [activeTeacherIds, activityClassroomId, activityClassroomIds, activityTeacherId, supportClassroomId, supportClassroomIds, supportTeacherId])
  function belongsToScope(student: ManagedStudent, teacherId: string, classroomId: string) {
    if (teacherId !== 'all' && student.teacherId !== teacherId) return false
    if (classroomId === 'all') return true
    if (classroomId === 'unassigned') return !student.classroom
    return student.classroom?.id === classroomId
  }
  const sevenDaysAgo = Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60
  const recentlyActive = activeStudents
    .filter((student) => (student.latestActivityAt ?? 0) >= sevenDaysAgo && belongsToScope(student, activityTeacherId, activityClassroomId))
  const needsAttention = activeStudents
    .map((student) => ({ student, category: supportCategoryFor(student, sevenDaysAgo) }))
    .filter((row): row is { student: ManagedStudent; category: Exclude<SupportCategory, 'all'> } => row.category !== null)
    .filter((row) => belongsToScope(row.student, supportTeacherId, supportClassroomId) && (supportCategory === 'all' || row.category === supportCategory))
    .sort((left, right) => {
      const priority = { low: 0, idle: 1, not_started: 2 }
      return priority[left.category] - priority[right.category]
        || (left.student.averageScore10 ?? 10) - (right.student.averageScore10 ?? 10)
    })
    .slice(0, 10)
  const recentStudents = [...recentlyActive]
    .sort((left, right) => (right.latestActivityAt ?? 0) - (left.latestActivityAt ?? 0))
    .slice(0, 10)
  const teacherRows = activeTeachers.map((teacher) => {
    const managed = activeStudents.filter((student) => student.teacherId === teacher.id)
    const scored = managed.filter((student) => student.averageScore10 !== null)
    return {
      ...teacher,
      classroomCount: visibleClassrooms.filter((classroom) => classroom.currentTeacherId === teacher.id).length,
      average: scored.length ? scored.reduce((sum, student) => sum + (student.averageScore10 ?? 0), 0) / scored.length : null,
      completed: managed.reduce((sum, student) => sum + student.completedQuizCount, 0),
    }
  }).sort((left, right) => right.completed - left.completed).slice(0, 10)

  return (
    <div className="management-overview-layout">
      {role === 'teacher' && pendingPracticalCount > 0 && <section className="management-overview-practical" role="status"><div><span>Sản phẩm sáng tạo</span><h2>{pendingPracticalCount} bài mới cần xem</h2><p>Ảnh và video học sinh vừa nộp đang chờ phản hồi của thầy cô.</p></div><a href="/management?section=student-work&tab=creative_build">Xem sản phẩm →</a></section>}
      <section className="management-overview-focus">
        <header className={role === 'teacher' ? 'has-class-filter' : 'has-scope-filter'}><div><h2>Học sinh cần hỗ trợ</h2></div>{role === 'teacher' ? <OverviewClassFilter label="Lọc học sinh cần hỗ trợ theo lớp" classrooms={visibleClassrooms} includeUnassigned={supportHasUnassignedStudents} value={supportClassroomId} onChange={setSupportClassroomId} /> : <OverviewAdminScopeFilter label="Lọc học sinh cần hỗ trợ theo giáo viên và lớp" teachers={activeTeachers} classrooms={visibleClassrooms} includeUnassigned={supportHasUnassignedStudents} teacherId={supportTeacherId} classroomId={supportClassroomId} onTeacherChange={(value) => { setSupportTeacherId(value); setSupportClassroomId('all') }} onClassroomChange={setSupportClassroomId} />}</header>
        <nav className="management-overview-reason-filter" aria-label="Lọc lý do cần hỗ trợ">{([
          ['all', 'Tất cả'], ['low', 'Điểm thấp'], ['idle', 'Ít hoạt động'], ['not_started', 'Chưa bắt đầu'],
        ] as const).map(([category, label]) => <button key={category} type="button" aria-pressed={supportCategory === category} className={supportCategory === category ? 'is-active' : ''} onClick={() => setSupportCategory(category)}>{label}</button>)}</nav>
        {needsAttention.map(({ student, category }) => <article key={student.id}><span aria-hidden="true">{student.name.slice(0, 1)}</span><div><strong>{student.name}</strong><small>{SUPPORT_LABELS[category]} · {role === 'teacher' ? student.classroom?.name ?? 'Chưa xếp lớp' : `${student.teacherName ?? 'Chưa có giáo viên'} · ${student.classroom?.name ?? 'Chưa xếp lớp'}`}</small></div><b>{formatScore10(student.averageScore10)}</b><button type="button" className="management-overview-open-student" onClick={() => onViewStudent(student.id)}>Xem hồ sơ</button></article>)}
        {needsAttention.length === 0 && <div className="management-overview-empty"><strong>Chưa có học sinh cần hỗ trợ</strong></div>}
      </section>
      <section className="management-overview-activity">
        <header className={role === 'teacher' ? 'has-class-filter' : 'has-scope-filter'}><div><span>7 ngày gần đây</span><h2>{recentlyActive.length} học sinh có hoạt động</h2></div>{role === 'teacher' ? <OverviewClassFilter label="Lọc hoạt động gần đây theo lớp" classrooms={visibleClassrooms} includeUnassigned={activityHasUnassignedStudents} value={activityClassroomId} onChange={setActivityClassroomId} /> : <OverviewAdminScopeFilter label="Lọc hoạt động gần đây theo giáo viên và lớp" teachers={activeTeachers} classrooms={visibleClassrooms} includeUnassigned={activityHasUnassignedStudents} teacherId={activityTeacherId} classroomId={activityClassroomId} onTeacherChange={(value) => { setActivityTeacherId(value); setActivityClassroomId('all') }} onClassroomChange={setActivityClassroomId} />}</header>
        {recentStudents.map((student) => <article key={student.id}><div><strong>{student.name}</strong><small>{role === 'admin' ? `${student.teacherName ?? 'Chưa có giáo viên'} · ` : ''}{student.classroom?.name ?? 'Chưa xếp lớp'} · {formatActivity(student.latestActivityAt)}</small></div><span>{student.completedQuizCount} đề</span><b>{progressAverage(student)}%</b></article>)}
        {recentStudents.length === 0 && <div className="management-overview-empty"><strong>Chưa ghi nhận hoạt động học</strong></div>}
      </section>
      {role === 'admin' && <section className="management-overview-teachers">
        <header><div><span>Theo giáo viên</span><h2>Phạm vi đang quản lý</h2></div><a href="/management?section=teachers">Quản lý giáo viên</a></header>
        <div className="management-overview-table-head"><span>Giáo viên</span><span>Lớp</span><span>Học sinh</span><span>Lượt làm</span><span>Điểm TB</span></div>
        {teacherRows.map((teacher) => <article key={teacher.id}><strong>{teacher.name}</strong><span>{teacher.classroomCount}</span><span>{teacher.studentCount}</span><span>{teacher.completed}</span><b>{formatScore10(teacher.average)}</b></article>)}
        {teacherRows.length === 0 && <div className="management-overview-empty"><strong>Chưa có giáo viên đang hoạt động</strong><p>Tạo tài khoản giáo viên để bắt đầu tổ chức lớp học.</p></div>}
      </section>}
    </div>
  )
}

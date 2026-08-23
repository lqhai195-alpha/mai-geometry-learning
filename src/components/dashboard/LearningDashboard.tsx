'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import type { LearningDashboardData } from '@/modules/classroom/domain/models'
import type { CoreLessonSummary } from '@/modules/curriculum/domain/lesson'
import {
  LEARNING_PATH_GRADES,
  lessonsInLearningPathGrade,
  orderLearningPathLessons,
} from '@/modules/curriculum/domain/learningPath'
import { LessonShapeGlyph } from './LessonShapeGlyph'

function todayLabel(): string {
  const value = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
  return value.slice(0, 1).toUpperCase() + value.slice(1)
}

function roleLabel(role: LearningDashboardData['role']): string {
  if (role === 'admin') return 'Quản trị viên'
  if (role === 'teacher') return 'Giáo viên'
  if (role === 'student') return 'Học sinh'
  return 'Khách tham quan'
}

function rolePrompt(role: LearningDashboardData['role']): string {
  if (role === 'admin') return 'Quản lý giáo viên, học sinh và những tài khoản cần hỗ trợ từ một nơi.'
  if (role === 'teacher') return 'Xem kết quả mới, nhận ra học sinh cần hỗ trợ rồi mở bài học khi cần.'
  return 'Chọn khối lớp, chạm vào một hình và bắt đầu từ điều em tò mò nhất.'
}

function roleHeadline(role: LearningDashboardData['role']): string {
  if (role === 'admin') return 'hôm nay cần xử lý gì?'
  if (role === 'teacher') return 'lớp mình cần gì hôm nay?'
  return 'hôm nay học gì?'
}

function greetingName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return words.length > 3 ? words.slice(-2).join(' ') : name
}

function scorePercent(score: number, total: number): number {
  return total > 0 ? Math.round((score / total) * 100) : 0
}

function relativeActivityLabel(createdAt: number): string {
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() / 1000 - createdAt) / 60))
  if (elapsedMinutes < 1) return 'Vừa xong'
  if (elapsedMinutes < 60) return `${elapsedMinutes} phút trước`
  const elapsedHours = Math.floor(elapsedMinutes / 60)
  if (elapsedHours < 24) return `${elapsedHours} giờ trước`
  return `${Math.floor(elapsedHours / 24)} ngày trước`
}

function lessonKindLabel(lesson: CoreLessonSummary): string {
  return lesson.kind === 'curved' ? 'Mặt cong' : 'Đa diện'
}

function ScrollTypingHeadline({ id, text }: { id: string; text: string }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [started, setStarted] = useState(false)
  const [visibleCharacters, setVisibleCharacters] = useState(0)
  const [reduceMotion, setReduceMotion] = useState(false)
  const characters = Array.from(text)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReduceMotion(mediaQuery.matches)
    updatePreference()
    mediaQuery.addEventListener('change', updatePreference)
    return () => mediaQuery.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    const heading = headingRef.current
    if (!heading) return

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      setStarted(true)
      observer.disconnect()
    }, { threshold: 0.45, rootMargin: '0px 0px -8% 0px' })

    observer.observe(heading)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!started) return
    if (reduceMotion) {
      setVisibleCharacters(characters.length)
      return
    }

    setVisibleCharacters(0)
    let characterIndex = 0
    let timer = 0
    const typeNextCharacter = () => {
      characterIndex += 1
      setVisibleCharacters(characterIndex)
      if (characterIndex >= characters.length) return
      const currentCharacter = characters[characterIndex - 1]
      timer = window.setTimeout(typeNextCharacter, currentCharacter === ' ' ? 28 : currentCharacter === '.' ? 150 : 44)
    }
    timer = window.setTimeout(typeNextCharacter, 160)
    return () => window.clearTimeout(timer)
  }, [characters.length, reduceMotion, started, text])

  const complete = visibleCharacters >= characters.length
  return (
    <h2
      ref={headingRef}
      id={id}
      aria-label={text}
      className={`learning-path-typing ${text.length > 30 ? 'is-long' : ''} ${started ? 'is-started' : ''} ${complete ? 'is-complete' : ''}`}
    >
      <span className="learning-path-typing-reserve" aria-hidden="true">{text}</span>
      <span className="learning-path-typing-run" aria-hidden="true">
        {characters.slice(0, visibleCharacters).join('')}
        <i />
      </span>
    </h2>
  )
}

export function LearningDashboard() {
  const [dashboard, setDashboard] = useState<LearningDashboardData | null>(null)
  const [lessons, setLessons] = useState<CoreLessonSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [dashboardResponse, curriculumResponse] = await Promise.all([
        fetch('/api/dashboard', { cache: 'no-store' }),
        fetch('/api/curriculum/lessons', { cache: 'no-store' }),
      ])
      const [dashboardData, curriculumData] = await Promise.all([
        dashboardResponse.json(),
        curriculumResponse.json(),
      ])
      if (!dashboardResponse.ok) throw new Error(dashboardData.error ?? 'Không tải được không gian học tập.')
      if (!curriculumResponse.ok) throw new Error(curriculumData.error ?? 'Không tải được bài học.')
      setDashboard(dashboardData.dashboard)
      setLessons(orderLearningPathLessons(curriculumData.lessons ?? []))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được không gian học tập.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  if (loading) {
    return (
      <main id="main-content" className="learning-home-shell">
        <div className="learning-home-loading" aria-live="polite">
          <span />
          <div><i /><i /><i /></div>
          <p>Đang dựng không gian hình học...</p>
        </div>
      </main>
    )
  }

  if (error || !dashboard) {
    return (
      <main id="main-content" className="learning-home-shell">
        <div className="learning-home-error" role="alert">
          <span>Không gian học tập</span>
          <h1>Chưa tải được bài học.</h1>
          <p>{error ?? 'Không có dữ liệu.'}</p>
          <button type="button" onClick={() => void load()}>Thử lại</button>
        </div>
      </main>
    )
  }

  const resumeLesson = lessons.find((lesson) => lesson.key === dashboard.resume?.lessonKey) ?? lessons[0]
  const resumeHref = dashboard.resume?.href ?? (resumeLesson ? `/learn/${resumeLesson.key}` : '/dashboard')
  const resumePercent = dashboard.resume?.percent ?? 0
  const openAssignments = dashboard.assignments.filter((assignment) => !assignment.completed)
  const staffView = dashboard.role === 'admin' || dashboard.role === 'teacher'
  const teacherResults = dashboard.submissions.slice(0, 4)
  const teacherAttentionCount = dashboard.submissions.filter((submission) => scorePercent(submission.score, submission.total) < 70).length

  const lessonTitle = (lessonKey: string) => lessons.find((lesson) => lesson.key === lessonKey)?.title ?? 'Bài hình khối'

  return (
    <main id="main-content" className="learning-home-shell">
      <motion.header
        className="learning-home-hero"
        data-role={dashboard.role}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.62, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div className="learning-home-intro">
          <p className="learning-home-kicker">{todayLabel()} · {roleLabel(dashboard.role)}</p>
          <h1><span>Chào <em title={dashboard.name}>{greetingName(dashboard.name)}</em>,</span><span>{roleHeadline(dashboard.role)}</span></h1>
          <p>{rolePrompt(dashboard.role)}</p>
          <dl className="learning-home-pulse" data-count={dashboard.stats.length} data-role={dashboard.role} aria-label="Tổng quan học tập">
            {dashboard.stats.map((stat) => {
              const isTeacherContact = dashboard.role === 'student'
                && stat.label === 'Giáo viên phụ trách'
              return (
              <div key={stat.label} className={isTeacherContact ? 'learning-home-contact-stat' : undefined}>
                <dt>{stat.label === 'Bài học 3D' ? 'Hình khối trong thực tiễn' : stat.label}</dt>
                <dd>{stat.value}</dd>
                {isTeacherContact ? (
                  dashboard.teacherContact?.displayPhone ? (
                    <>
                      <small className="learning-home-contact-context">{stat.note}</small>
                      <p className="learning-home-contact-phone">{dashboard.teacherContact.displayPhone}</p>
                      <div className="learning-home-contact-actions">
                        <a href={dashboard.teacherContact.zaloHref ?? '#'} target="_blank" rel="noreferrer">Nhắn Zalo</a>
                        <a href={dashboard.teacherContact.telHref ?? '#'}>Gọi điện</a>
                      </div>
                    </>
                  ) : <><small className="learning-home-contact-context">{stat.note}</small><p className="learning-home-contact-phone is-missing">Giáo viên chưa cập nhật số liên hệ.</p></>
                ) : <small>{stat.note}</small>}
              </div>
              )
            })}
          </dl>
        </div>

        {!staffView && resumeLesson && (
          <a href={resumeHref} className="learning-home-resume">
            <div className="learning-home-resume-copy">
              <span>{staffView ? 'Bài học nổi bật' : resumePercent > 0 ? 'Tiếp tục bài đang học' : 'Gợi ý mở đầu'}</span>
              <p>{LEARNING_PATH_GRADES.find((grade) => grade.band === resumeLesson.band)?.label} · {lessonKindLabel(resumeLesson)}</p>
              <h2 className={resumeLesson.key === 'cube' ? 'is-single-line' : undefined}>{resumeLesson.title}</h2>
              <div className="learning-home-resume-progress">
                <b>{staffView ? 'Toàn bộ nội dung' : resumePercent > 0 ? `${resumePercent}% đã hoàn thành` : 'Sẵn sàng bắt đầu'}</b>
                <span><i style={{ width: `${staffView ? 100 : resumePercent}%` }} /></span>
              </div>
              <strong>{staffView ? 'Xem bài học' : resumePercent > 0 ? 'Học tiếp' : 'Vào bài'} <i aria-hidden="true">→</i></strong>
            </div>
            <div className="learning-home-resume-shape">
              <LessonShapeGlyph lessonKey={resumeLesson.key} />
              <span aria-hidden="true">{resumeLesson.primaryFormula ?? '3D'}</span>
            </div>
          </a>
        )}

        {dashboard.role === 'teacher' && (
          <section className="learning-home-role-focus" data-role="teacher" aria-labelledby="teacher-focus-title">
            <header>
              <span>Ưu tiên hôm nay</span>
              <p>{teacherAttentionCount > 0 ? `${teacherAttentionCount} kết quả dưới 7 điểm` : 'Nhịp học đang ổn định'}</p>
              <h2 id="teacher-focus-title">{teacherAttentionCount > 0 ? 'Xem học sinh cần hỗ trợ trước.' : 'Theo dõi kết quả mới của lớp.'}</h2>
            </header>
            <div className="learning-home-role-list">
              {teacherResults.length > 0 ? teacherResults.map((submission) => {
                const percent = scorePercent(submission.score, submission.total)
                return (
                  <article key={submission.id} data-attention={percent < 70 ? 'true' : undefined}>
                    <span aria-hidden="true">{submission.studentName?.trim().slice(0, 1).toUpperCase() || 'H'}</span>
                    <div><b>{submission.studentName ?? 'Học sinh'}</b><small>{lessonTitle(submission.shapeKey)} · {relativeActivityLabel(submission.createdAt)}</small></div>
                    <strong>{submission.score}/{submission.total}</strong>
                  </article>
                )
              }) : (
                <div className="learning-home-role-empty"><b>Chưa có kết quả mới.</b><p>Kết quả học sinh nộp sẽ xuất hiện tại đây để thầy cô xem nhanh.</p></div>
              )}
            </div>
            <footer>
              <a href="/management">Mở không gian giáo viên <i aria-hidden="true">→</i></a>
              <small>{dashboard.classrooms.length > 0 ? `${dashboard.classrooms.length} lớp · ${dashboard.assignments.length} bài đã giao` : `${dashboard.stats[0]?.value ?? '0'} học sinh đang quản lý`}</small>
            </footer>
          </section>
        )}

        {dashboard.role === 'admin' && (
          <section className="learning-home-role-focus" data-role="admin" aria-labelledby="admin-focus-title">
            <header>
              <span>Điều hành hệ thống</span>
              <p>Tài khoản và học tập</p>
              <h2 id="admin-focus-title">Bắt đầu từ việc cần xử lý ngay.</h2>
            </header>
            <div className="learning-home-admin-actions">
              <a href="/management"><span>01</span><div><b>Quản lý giáo viên</b><small>Tạo tài khoản, cập nhật liên hệ và reset mật khẩu.</small></div><i aria-hidden="true">↗</i></a>
              <a href="/management"><span>02</span><div><b>Quản lý học sinh</b><small>Xem giáo viên phụ trách, tiến trình và kết quả gần nhất.</small></div><i aria-hidden="true">↗</i></a>
              <a href="#learning-path-title"><span>03</span><div><b>Kiểm tra nội dung học</b><small>Mở toàn bộ bài với chế độ xem không lưu tiến độ.</small></div><i aria-hidden="true">↓</i></a>
            </div>
            <footer>
              <a href="/management">Vào trang quản trị <i aria-hidden="true">→</i></a>
              <small>Dữ liệu tổng quan được cập nhật theo lần tải trang gần nhất.</small>
            </footer>
          </section>
        )}
      </motion.header>

      {!staffView && openAssignments.length > 0 && (
        <aside className="learning-home-reminder">
          <span>{openAssignments.length} bài đang chờ</span>
          <p>{openAssignments[0]?.title}</p>
          <a href={`/learn/${openAssignments[0]?.shapeKey}${openAssignments[0]?.id.startsWith('preview-') ? '' : `?assignment=${openAssignments[0]?.id}`}`}>Mở bài được giao →</a>
        </aside>
      )}

      {!staffView && (
        <section className="learning-home-agenda" aria-label="Lịch học hôm nay">
          <article>
            <div><span>Hôm nay luyện tập gì</span><h2>Ôn lại điều em chưa chắc</h2><p>Chọn hình khối hoặc chủ đề kiến thức để làm một lượt 10 câu theo nhịp của em.</p></div>
            <a href="/practice">Mở Luyện tập <i aria-hidden="true">→</i></a>
          </article>
          <article>
            <div><span>Hôm nay kiểm tra gì</span><h2>{openAssignments[0]?.title ?? 'Chưa có bài kiểm tra mới'}</h2><p>{openAssignments[0]?.instructions ?? 'Khi giáo viên giao bài, đề sẽ xuất hiện ở đây cùng thời gian và trạng thái.'}</p></div>
            <a href={openAssignments[0] ? `/exams?assignment=${openAssignments[0].id}` : '/exams'}>{openAssignments[0] ? 'Vào bài kiểm tra' : 'Xem mục Vào thi'} <i aria-hidden="true">→</i></a>
          </article>
        </section>
      )}

      <section className="learning-path" aria-labelledby="learning-path-title">
        <header className="learning-path-heading">
          <div>
            <p>{staffView ? 'Thư viện nội dung Toán 7-9' : 'Hành trình Toán 7-9'}</p>
            <ScrollTypingHeadline
              id="learning-path-title"
              text={staffView ? 'Mở một bài để xem trải nghiệm học sinh.' : 'Chọn một hình để bắt đầu.'}
            />
          </div>
          <span>{staffView ? 'Chế độ xem của thầy cô không lưu tiến độ hoặc kết quả' : 'Thứ tự học được sắp theo tài liệu giáo viên'}</span>
        </header>

        <div className="learning-path-grades">
          {LEARNING_PATH_GRADES.map((grade, gradeIndex) => {
            const gradeLessons = lessonsInLearningPathGrade(lessons, grade)
            return (
              <motion.section
                className="learning-grade"
                data-band={grade.band}
                key={grade.band}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.58, delay: gradeIndex * 0.06, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <header className="learning-grade-heading">
                  <span>{String(gradeIndex + 7).padStart(2, '0')}</span>
                  <div><p>{grade.label}</p><h3>{grade.title}</h3><small>{grade.description}</small></div>
                  <b>{gradeLessons.length} bài</b>
                </header>
                <div className="learning-grade-grid">
                  {gradeLessons.map((lesson, lessonIndex) => (
                    <motion.a
                      href={`/learn/${lesson.key}`}
                      className={`learning-lesson-card ${lesson.key === resumeLesson?.key ? 'is-current' : ''}`}
                      key={lesson.key}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.46, delay: lessonIndex * 0.055 }}
                    >
                      <div className="learning-lesson-card-top">
                        <span>{String(lessonIndex + 1).padStart(2, '0')}</span>
                        <small>{lessonKindLabel(lesson)}</small>
                      </div>
                      <div className="learning-lesson-visual"><LessonShapeGlyph lessonKey={lesson.key} /></div>
                      <div className="learning-lesson-copy">
                        <h4>{lesson.title}</h4>
                        <p>{lesson.description}</p>
                      </div>
                      <footer>
                        <span>{lesson.primaryFormula ?? `${lesson.exampleCount} ví dụ`}</span>
                        <b>{lesson.key === resumeLesson?.key && resumePercent > 0 ? 'Học tiếp' : staffView ? 'Xem bài' : 'Vào học'} <i aria-hidden="true">↗</i></b>
                      </footer>
                    </motion.a>
                  ))}
                </div>
              </motion.section>
            )
          })}
        </div>
      </section>

    </main>
  )
}

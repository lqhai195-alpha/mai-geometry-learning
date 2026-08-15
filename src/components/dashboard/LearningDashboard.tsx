'use client'

import { useEffect, useState } from 'react'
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
  if (role === 'admin' || role === 'teacher') {
    return 'Chọn một hình khối để xem toàn bộ trải nghiệm mà học sinh sẽ nhìn thấy.'
  }
  return 'Chọn khối lớp, chạm vào một hình và bắt đầu từ điều em tò mò nhất.'
}

function lessonKindLabel(lesson: CoreLessonSummary): string {
  return lesson.kind === 'curved' ? 'Mặt cong' : 'Đa diện'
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

  return (
    <main id="main-content" className="learning-home-shell">
      <motion.header
        className="learning-home-hero"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.62, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div className="learning-home-intro">
          <p className="learning-home-kicker">{todayLabel()} · {roleLabel(dashboard.role)}</p>
          <h1><span>Chào <em>{dashboard.name}</em>,</span><span>hôm nay học gì?</span></h1>
          <p>{rolePrompt(dashboard.role)}</p>
          <dl className="learning-home-pulse" data-count={dashboard.stats.length} aria-label="Tổng quan học tập">
            {dashboard.stats.map((stat) => {
              const isTeacherContact = dashboard.role === 'student'
                && stat.label === 'Giáo viên phụ trách'
              return (
              <div key={stat.label} className={isTeacherContact ? 'learning-home-contact-stat' : undefined}>
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
                {isTeacherContact ? (
                  dashboard.teacherContact?.displayPhone ? (
                    <>
                      <small>{dashboard.teacherContact.displayPhone}</small>
                      <div className="learning-home-contact-actions">
                        <a href={dashboard.teacherContact.zaloHref ?? '#'} target="_blank" rel="noreferrer">Nhắn Zalo</a>
                        <a href={dashboard.teacherContact.telHref ?? '#'}>Gọi điện</a>
                      </div>
                    </>
                  ) : <small>Giáo viên chưa cập nhật số liên hệ.</small>
                ) : <small>{stat.note}</small>}
              </div>
              )
            })}
          </dl>
        </div>

        {resumeLesson && (
          <a href={resumeHref} className="learning-home-resume">
            <div className="learning-home-resume-copy">
              <span>{staffView ? 'Bài học nổi bật' : resumePercent > 0 ? 'Tiếp tục bài đang học' : 'Gợi ý mở đầu'}</span>
              <p>{LEARNING_PATH_GRADES.find((grade) => grade.band === resumeLesson.band)?.label} · {lessonKindLabel(resumeLesson)}</p>
              <h2>{resumeLesson.title}</h2>
              <small>{resumeLesson.description}</small>
              <div className="learning-home-resume-progress">
                <span><i style={{ width: `${staffView ? 100 : resumePercent}%` }} /></span>
                <b>{staffView ? 'Toàn bộ nội dung' : resumePercent > 0 ? `${resumePercent}% đã hoàn thành` : 'Sẵn sàng bắt đầu'}</b>
              </div>
              <strong>{staffView ? 'Xem bài học' : resumePercent > 0 ? 'Học tiếp' : 'Vào bài'} <i aria-hidden="true">→</i></strong>
            </div>
            <div className="learning-home-resume-shape">
              <LessonShapeGlyph lessonKey={resumeLesson.key} />
              <span aria-hidden="true">{resumeLesson.primaryFormula ?? '3D'}</span>
            </div>
          </a>
        )}
      </motion.header>

      {openAssignments.length > 0 && (
        <aside className="learning-home-reminder">
          <span>{openAssignments.length} bài đang chờ</span>
          <p>{openAssignments[0]?.title}</p>
          <a href={`/learn/${openAssignments[0]?.shapeKey}${openAssignments[0]?.id.startsWith('preview-') ? '' : `?assignment=${openAssignments[0]?.id}`}`}>Mở bài được giao →</a>
        </aside>
      )}

      <section className="learning-path" aria-labelledby="learning-path-title">
        <header className="learning-path-heading">
          <div>
            <p>Hành trình Khối 7-9</p>
            <h2 id="learning-path-title">Chọn một hình để bắt đầu.</h2>
          </div>
          <span>Thứ tự học được sắp theo tài liệu giáo viên</span>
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

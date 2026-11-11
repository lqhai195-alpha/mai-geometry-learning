'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button, Dialog, Modal, ModalOverlay } from 'react-aria-components'
import { LEARNING_PATH_GRADES } from '@/modules/curriculum/domain/learningPath'
import type {
  LearningRecordAttempt,
  LearningRecordLesson,
  StudentLearningRecord,
} from '@/modules/learning/domain/studentLearningRecord'

const TOPIC_NAMES: Record<string, string> = {
  recognition: 'Nhận biết hình',
  objects: 'Liên hệ vật thể',
  formulas: 'Công thức',
  matching: 'Ghép kiến thức',
  custom: 'Kiến thức bổ sung',
}

function CloseIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
}

function formatScore10(value: number | null) {
  if (value === null) return '—'
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}/10`
}

function formatActivity(timestamp: number | null) {
  if (!timestamp) return 'Chưa có hoạt động'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' })
    .format(new Date(timestamp * 1000))
}

function statusText(lesson: LearningRecordLesson) {
  if (lesson.status === 'completed') return 'Đã hoàn thành'
  if (lesson.status === 'in_progress') return lesson.percent > 0 ? `Đang học · ${lesson.percent}%` : 'Đang học'
  return 'Chưa học'
}

function sourceText(source: string) {
  if (source === 'teacher_exercise') return 'Bài giáo viên giao'
  if (source === 'self_practice') return 'Tự luyện'
  if (source === 'classroom_exam') return 'Bài kiểm tra'
  return 'Luyện trong bài học'
}

function topicText(topic: string) {
  return TOPIC_NAMES[topic] ?? topic.replaceAll('_', ' ')
}

function AttemptHistory({ attempts }: { attempts: LearningRecordAttempt[] }) {
  return (
    <div className="learning-record-attempts">
      <header><span>Lịch sử luyện tập</span><small>Lượt gần nhất hiển thị trước</small></header>
      <ol>
        {attempts.map((attempt) => (
          <li key={attempt.id}>
            <span>{String(attempt.attemptNumber).padStart(2, '0')}</span>
            <div>
              <strong>Lần {attempt.attemptNumber}</strong>
              <small>{sourceText(attempt.source)} · {formatActivity(attempt.createdAt)}</small>
              {attempt.weakTopics.length > 0 && <p>Cần xem lại: {attempt.weakTopics.map(topicText).join(', ')}</p>}
            </div>
            <b>{attempt.score}/{attempt.total}</b>
          </li>
        ))}
      </ol>
    </div>
  )
}

function LessonRow({ lesson, open, onToggle }: {
  lesson: LearningRecordLesson
  open: boolean
  onToggle: () => void
}) {
  const hasAttempts = lesson.practice.attemptCount > 0
  return (
    <article className="learning-record-lesson" data-status={lesson.status}>
      <button type="button" disabled={!hasAttempts} aria-expanded={hasAttempts ? open : undefined} onClick={onToggle}>
        <div>
          <h3>{lesson.title}</h3>
          <p>{statusText(lesson)}{lesson.lastActivityAt ? ` · ${formatActivity(lesson.lastActivityAt)}` : ''}</p>
        </div>
        <span className="learning-record-lesson-result">
          <strong>{formatScore10(lesson.practice.latestScore10)}</strong>
          <small>{hasAttempts ? `${lesson.practice.attemptCount} lượt · cao nhất ${formatScore10(lesson.practice.bestScore10)}` : 'Chưa luyện tập'}</small>
        </span>
        <i aria-hidden="true">{hasAttempts ? '⌄' : '—'}</i>
      </button>
      {lesson.status !== 'not_started' && <progress className="learning-record-progress" aria-label={`Tiến trình ${lesson.percent}%`} max={100} value={lesson.percent} />}
      {open && hasAttempts && <AttemptHistory attempts={lesson.practice.attempts} />}
    </article>
  )
}

export function StudentLearningRecordView({ record }: { record: StudentLearningRecord }) {
  const [expandedLessonKey, setExpandedLessonKey] = useState<string | null>(null)
  return (
    <div className="learning-record-view">
      <LearningRecordSummary record={record} />
      <LearningRecordLessons record={record} expandedLessonKey={expandedLessonKey} onToggle={setExpandedLessonKey} />
    </div>
  )
}

function LearningRecordSummary({ record }: { record: StudentLearningRecord }) {
  return <section className="learning-record-summary" aria-label="Tổng quan kết quả học tập">
    <div><strong>{record.summary.completedLessons}/{record.summary.totalLessons}</strong><span>Bài hoàn thành</span></div>
    <div><strong>{record.summary.mainAttemptCount}</strong><span>Lượt luyện tập</span></div>
    <div><strong>{formatScore10(record.summary.averageScore10)}</strong><span>Điểm trung bình</span></div>
    <p>Hoạt động gần nhất: <b>{formatActivity(record.summary.latestActivityAt)}</b></p>
  </section>
}

function LearningRecordLessons({ record, expandedLessonKey, onToggle }: {
  record: StudentLearningRecord
  expandedLessonKey: string | null
  onToggle: (key: string | null) => void
}) {
  return <div className="learning-record-grades">
        {LEARNING_PATH_GRADES.map((grade) => {
          const lessons = record.lessons.filter((lesson) => lesson.band === grade.band)
          if (lessons.length === 0) return null
          const completed = lessons.filter((lesson) => lesson.status === 'completed').length
          return (
            <section className="learning-record-grade" key={grade.band}>
              <header>
                <div><span>{grade.label}</span><h2>{grade.title}</h2></div>
                <small>{completed}/{lessons.length} bài hoàn thành</small>
              </header>
              <div>
                {lessons.map((lesson) => (
                  <LessonRow
                    key={lesson.key}
                    lesson={lesson}
                    open={expandedLessonKey === lesson.key}
                    onToggle={() => onToggle(expandedLessonKey === lesson.key ? null : lesson.key)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </div>
}

type ManagementProfile = {
  id: string
  name: string
  username: string
  status: string
  teacherName: string | null
}

type ManagementExamAttempt = {
  id: string
  examId: string
  title: string
  classroomName: string
  score: number
  total: number
  createdAt: number
  examStatus: string
}

type ManagementWork = {
  practical: Array<{ id: string; activityKey: string; activityTitle: string; lessonKey: string; status: string; latestAttemptNumber: number; updatedAt: number; latestFeedback: { body: string; authorName: string; createdAt: number } | null }>
  realWorld: Array<{ id: string; lessonKey: string; prompt: string; updatedAt: number; latestFeedback: { body: string; authorName: string; createdAt: number } | null }>
}

function ManagementRecordOverview({ record, examAttempts, work }: { record: StudentLearningRecord; examAttempts: ManagementExamAttempt[]; work: ManagementWork | null }) {
  const creativeCount = work?.practical.filter((item) => item.activityKey === 'creative_build').length ?? 0
  const latestActivityAt = Math.max(record.summary.latestActivityAt ?? 0, ...examAttempts.map((item) => item.createdAt), ...(work?.practical.map((item) => item.updatedAt) ?? []), ...(work?.realWorld.map((item) => item.updatedAt) ?? [])) || null
  return <div className="learning-record-management-overview">
    <div className="learning-record-overview-metrics">
      <div><strong>{record.summary.completedLessons}/{record.summary.totalLessons}</strong><span>Bài học hoàn thành</span></div>
      <div><strong>{record.summary.mainAttemptCount}</strong><span>Lượt luyện tập</span></div>
      <div><strong>{examAttempts.length}</strong><span>Bài kiểm tra đã nộp</span></div>
      <div><strong>{creativeCount + (work?.realWorld.length ?? 0)}</strong><span>Sản phẩm & bài toán</span></div>
    </div>
    <p>Hoạt động gần nhất <b>{formatActivity(latestActivityAt)}</b></p>
  </div>
}

function ManagementPracticeHistory({ record }: { record: StudentLearningRecord }) {
  const attempts = useMemo(() => record.lessons.flatMap((lesson) => lesson.practice.attempts.map((attempt) => ({ ...attempt, lessonTitle: lesson.title })))
    .sort((left, right) => right.createdAt - left.createdAt || right.id.localeCompare(left.id)), [record])
  return <section className="learning-record-management-history"><header><div><h2>Luyện tập <small>{attempts.length} lượt</small></h2></div></header>{attempts.map((attempt) => <article key={attempt.id}><div><strong>{attempt.lessonTitle}</strong><small>{sourceText(attempt.source)} · {formatActivity(attempt.createdAt)}</small>{attempt.weakTopics.length > 0 && <p>Cần xem lại: {attempt.weakTopics.map(topicText).join(', ')}</p>}</div><b>{attempt.score}/{attempt.total}</b></article>)}{attempts.length === 0 && <p className="learning-record-inline-empty">Chưa có lượt luyện tập.</p>}</section>
}

function ManagementExamHistory({ attempts }: { attempts: ManagementExamAttempt[] }) {
  return <section className="learning-record-management-history"><header><div><h2>Bài kiểm tra <small>{attempts.length} bài</small></h2></div></header>{attempts.map((attempt) => <article key={attempt.id}><div><strong>{attempt.title}</strong><small>{attempt.classroomName} · {formatActivity(attempt.createdAt)}</small></div><b>{attempt.score}/{attempt.total}</b></article>)}{attempts.length === 0 && <p className="learning-record-inline-empty">Chưa có bài kiểm tra đã nộp.</p>}</section>
}

function ManagementWorkHistory({ work, record }: { work: ManagementWork; record: StudentLearningRecord }) {
  const lessonNames = new Map(record.lessons.map((lesson) => [lesson.key, lesson.title]))
  const creative = work.practical.filter((item) => item.activityKey === 'creative_build')
  return <div className="learning-record-work">
    <section>
      <header><h2>Sản phẩm sáng tạo</h2><span>{creative.length} bài</span></header>
      {creative.length ? creative.map((item) => <a key={item.id} href={`/management?section=student-work&tab=creative_build&student=${encodeURIComponent(record.studentId)}&submission=${encodeURIComponent(item.id)}`}>
        <span><strong>{lessonNames.get(item.lessonKey) ?? item.activityTitle}</strong><small>{item.activityTitle} · Lần {item.latestAttemptNumber} · {formatActivity(item.updatedAt)}</small>{item.latestFeedback && <em>{item.latestFeedback.authorName}: {item.latestFeedback.body}</em>}</span><b>{item.status === 'redo_requested' ? 'Cần làm lại' : 'Xem bài →'}</b>
      </a>) : <p className="learning-record-inline-empty">Chưa có sản phẩm được đăng.</p>}
    </section>
    <section>
      <header><h2>Giải quyết vấn đề thực tiễn</h2><span>{work.realWorld.length} bài</span></header>
      {work.realWorld.length ? work.realWorld.map((item) => <a key={item.id} href={`/management?section=student-work&tab=real_world&student=${encodeURIComponent(record.studentId)}&submission=${encodeURIComponent(item.id)}`}>
        <span><strong>{lessonNames.get(item.lessonKey) ?? 'Bài học hình khối'}</strong><small>{formatActivity(item.updatedAt)}</small><span className="learning-record-work-prompt">{item.prompt}</span>{item.latestFeedback && <em>{item.latestFeedback.authorName}: {item.latestFeedback.body}</em>}</span><b>Xem bài →</b>
      </a>) : <p className="learning-record-inline-empty">Chưa có bài làm được nộp.</p>}
    </section>
  </div>
}

function LearningRecordLoading() {
  return <div className="learning-record-loading" aria-label="Đang tải kết quả"><span /><span /><span /><span /></div>
}

export function LearningRecordModal({
  isOpen,
  title,
  description,
  record,
  managementProfile = null,
  examAttempts = [],
  work = null,
  loading,
  error,
  onClose,
  onRetry,
}: {
  isOpen: boolean
  title: string
  description: string
  record: StudentLearningRecord | null
  managementProfile?: ManagementProfile | null
  examAttempts?: ManagementExamAttempt[]
  work?: ManagementWork | null
  loading: boolean
  error: string | null
  onClose: () => void
  onRetry: () => void
}) {
  const [managementTab, setManagementTab] = useState<'overview' | 'learning' | 'results' | 'work'>('overview')
  const [expandedLessonKey, setExpandedLessonKey] = useState<string | null>(null)
  useEffect(() => {
    if (isOpen) {
      setManagementTab('overview')
      setExpandedLessonKey(null)
    }
  }, [isOpen, title])

  return (
    <ModalOverlay isOpen={isOpen} isDismissable className="learning-record-overlay" onOpenChange={(open) => { if (!open) onClose() }}>
      <Modal className="learning-record-modal">
        <Dialog aria-label={title} className="learning-record-dialog">
          <header className="learning-record-heading">
            <div><span>Hồ sơ học tập</span><h1>{title}</h1><p>{managementProfile ? `@${managementProfile.username} · ${managementProfile.teacherName ?? 'Chưa có giáo viên phụ trách'}${managementProfile.status === 'archived' ? ' · Đã lưu trữ' : ''}` : description}</p></div>
            <Button onPress={onClose} aria-label="Đóng kết quả học tập"><CloseIcon /></Button>
          </header>
          {managementProfile && <nav className="learning-record-management-tabs" aria-label="Khu vực hồ sơ học sinh">
            <button type="button" className={managementTab === 'overview' ? 'is-active' : ''} onClick={() => setManagementTab('overview')}>Tổng quan</button>
            <button type="button" className={managementTab === 'learning' ? 'is-active' : ''} onClick={() => setManagementTab('learning')}>Bài học</button>
            <button type="button" className={managementTab === 'results' ? 'is-active' : ''} onClick={() => setManagementTab('results')}>Kết quả</button>
            <button type="button" className={managementTab === 'work' ? 'is-active' : ''} onClick={() => setManagementTab('work')}>Bài làm</button>
          </nav>}
          <main>
            {loading && <LearningRecordLoading />}
            {!loading && error && <div className="learning-record-error"><strong>Chưa tải được kết quả học tập</strong><p>{error}</p><button type="button" onClick={onRetry}>Thử lại</button></div>}
            {!loading && !error && record && !managementProfile && <StudentLearningRecordView record={record} />}
            {!loading && !error && record && managementProfile && managementTab === 'overview' && <ManagementRecordOverview record={record} examAttempts={examAttempts} work={work} />}
            {!loading && !error && record && managementProfile && managementTab === 'learning' && <div className="learning-record-view"><LearningRecordLessons record={record} expandedLessonKey={expandedLessonKey} onToggle={setExpandedLessonKey} /></div>}
            {!loading && !error && record && managementProfile && managementTab === 'results' && <div className="learning-record-results"><ManagementPracticeHistory record={record} /><ManagementExamHistory attempts={examAttempts} /></div>}
            {!loading && !error && record && managementProfile && managementTab === 'work' && <ManagementWorkHistory work={work ?? { practical: [], realWorld: [] }} record={record} />}
          </main>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

'use client'

import { useState } from 'react'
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
      <section className="learning-record-summary" aria-label="Tổng quan kết quả học tập">
        <div><strong>{record.summary.completedLessons}/{record.summary.totalLessons}</strong><span>Bài hoàn thành</span></div>
        <div><strong>{record.summary.mainAttemptCount}</strong><span>Lượt luyện tập</span></div>
        <div><strong>{formatScore10(record.summary.averageScore10)}</strong><span>Điểm trung bình</span></div>
        <p>Hoạt động gần nhất: <b>{formatActivity(record.summary.latestActivityAt)}</b></p>
      </section>

      <div className="learning-record-grades">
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
                    onToggle={() => setExpandedLessonKey((current) => current === lesson.key ? null : lesson.key)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function LearningRecordLoading() {
  return <div className="learning-record-loading" aria-label="Đang tải kết quả"><span /><span /><span /><span /></div>
}

export function LearningRecordModal({
  isOpen,
  title,
  description,
  record,
  loading,
  error,
  onClose,
  onRetry,
}: {
  isOpen: boolean
  title: string
  description: string
  record: StudentLearningRecord | null
  loading: boolean
  error: string | null
  onClose: () => void
  onRetry: () => void
}) {
  return (
    <ModalOverlay isOpen={isOpen} isDismissable className="learning-record-overlay" onOpenChange={(open) => { if (!open) onClose() }}>
      <Modal className="learning-record-modal">
        <Dialog aria-label={title} className="learning-record-dialog">
          <header className="learning-record-heading">
            <div><span>Hồ sơ học tập</span><h1>{title}</h1><p>{description}</p></div>
            <Button onPress={onClose} aria-label="Đóng kết quả học tập"><CloseIcon /></Button>
          </header>
          <main>
            {loading && <LearningRecordLoading />}
            {!loading && error && <div className="learning-record-error"><strong>Chưa tải được kết quả học tập</strong><p>{error}</p><button type="button" onClick={onRetry}>Thử lại</button></div>}
            {!loading && !error && record && <StudentLearningRecordView record={record} />}
          </main>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

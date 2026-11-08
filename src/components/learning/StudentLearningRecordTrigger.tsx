'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { StudentLearningRecord } from '@/modules/learning/domain/studentLearningRecord'
import { LearningRecordModal } from './StudentLearningRecordView'

function ResultsIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7M3 19h18" /></svg>
}

function formatScore10(value: number | null) {
  if (value === null) return 'chưa có điểm'
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}/10`
}

type StudentLearningRecordContextValue = {
  open: () => void
  summary: string
}

const StudentLearningRecordContext = createContext<StudentLearningRecordContextValue | null>(null)

export function useStudentLearningRecord() {
  return useContext(StudentLearningRecordContext)
}

export function StudentLearningRecordProvider({
  children,
  studentName,
}: {
  children: ReactNode
  studentName: string | null
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [record, setRecord] = useState<StudentLearningRecord | null>(null)
  const [loading, setLoading] = useState(Boolean(studentName))
  const [error, setError] = useState<string | null>(null)

  const loadRecord = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/student/learning-record', { cache: 'no-store', signal })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không tải được kết quả học tập.')
      setRecord(data.record)
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === 'AbortError') return
      setError(reason instanceof Error ? reason.message : 'Không tải được kết quả học tập.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!studentName) {
      setIsOpen(false)
      setRecord(null)
      setLoading(false)
      setError(null)
      return
    }

    const controller = new AbortController()
    void loadRecord(controller.signal)
    return () => controller.abort()
  }, [loadRecord, studentName])

  const summary = record
    ? `${record.summary.completedLessons}/${record.summary.totalLessons} bài · ${record.summary.mainAttemptCount} lượt · ${formatScore10(record.summary.averageScore10)}`
    : loading ? 'Đang tổng hợp tiến trình và điểm số' : 'Bấm để xem lại kết quả'

  const contextValue = useMemo<StudentLearningRecordContextValue>(() => ({
    open: () => { setIsOpen(true); void loadRecord() },
    summary,
  }), [loadRecord, summary])

  return (
    <StudentLearningRecordContext.Provider value={contextValue}>
      {children}
      {studentName && (
        <LearningRecordModal
          isOpen={isOpen}
          title="Kết quả học tập của em"
          description={`Theo dõi những bài ${studentName} đã học và kết quả của từng lần luyện tập.`}
          record={record}
          loading={loading}
          error={error}
          onClose={() => setIsOpen(false)}
          onRetry={() => void loadRecord()}
        />
      )}
    </StudentLearningRecordContext.Provider>
  )
}

export function StudentLearningRecordTrigger({
  studentName,
  onBeforeOpen,
}: {
  studentName: string
  onBeforeOpen?: () => void
}) {
  const learningRecord = useContext(StudentLearningRecordContext)

  if (!learningRecord) {
    return (
      <StudentLearningRecordProvider studentName={studentName}>
        <StudentLearningRecordTrigger studentName={studentName} onBeforeOpen={onBeforeOpen} />
      </StudentLearningRecordProvider>
    )
  }

  return (
    <button
      type="button"
      className="account-learning-record"
      onClick={() => {
        onBeforeOpen?.()
        learningRecord.open()
      }}
    >
      <span><ResultsIcon /></span>
      <span><strong>Kết quả học tập</strong><small>{learningRecord.summary}</small></span>
      <i aria-hidden="true">›</i>
    </button>
  )
}

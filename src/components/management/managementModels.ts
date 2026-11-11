import type { StudentLearningRecord } from '@/modules/learning/domain/studentLearningRecord'

export type ManagedTeacher = {
  id: string
  name: string
  rawName: string
  username: string
  status: string
  archivedAt: number | null
  archiveReason: string | null
  mustChangePassword: boolean
  teacherTitle: 'thay' | 'co' | null
  teacherCode: string | null
  codeStatus: string
  phoneNumber: string | null
  displayPhone: string | null
  studentCount: number
  archivedStudentCount: number
  linkedStudentCount: number
}

export type ManagedStudent = {
  id: string
  name: string
  username: string
  status: string
  archivedAt: number | null
  archiveReason: string | null
  mustChangePassword: boolean
  teacherId: string | null
  teacherName: string | null
  classroom: { id: string; name: string; gradeLevel: number | null; academicYearId: string; academicYearLabel: string | null } | null
  progress: Array<{ lessonKey: string; percent: number; lastActivityAt: number | null }>
  latestActivityAt: number | null
  completedQuizCount: number
  averageScore10: number | null
  bestScore10: number | null
  latestSubmissionAt: number | null
  completedExamCount: number
  examAverageScore10: number | null
  examBestScore10: number | null
  latestExamSubmissionAt: number | null
}

export type ManagedClassroom = {
  id: string
  name: string
  gradeLevel: number | null
  status: string
  currentTeacherId: string | null
  academicYearId: string | null
}

export type ManagementOverview = {
  role: 'admin' | 'teacher'
  currentAcademicYearId: string | null
  registrationAcademicYearId: string | null
  pendingPracticalCount: number
  classrooms: ManagedClassroom[]
  deployedExamCount: number
  teachers: ManagedTeacher[]
  students: ManagedStudent[]
}

export type StudentDetails = {
  student: { id: string; name: string; username: string; status: string; teacherName: string | null }
  learningRecord: StudentLearningRecord
  examAttempts: Array<{ id: string; examId: string; title: string; classroomName: string; score: number; total: number; createdAt: number; examStatus: string }>
  work: {
    practical: Array<{ id: string; activityKey: string; activityTitle: string; lessonKey: string; status: string; latestAttemptNumber: number; updatedAt: number; latestFeedback: { body: string; authorName: string; createdAt: number } | null }>
    realWorld: Array<{ id: string; lessonKey: string; prompt: string; updatedAt: number; latestFeedback: { body: string; authorName: string; createdAt: number } | null }>
  }
}

export type TemporaryCredential = {
  name: string
  username: string
  password?: string
  teacherCode?: string
  teacherInvite?: string
  inviteExpiresAt?: number
}

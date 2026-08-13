export type DashboardRole = 'preview' | 'teacher' | 'student'

export interface DashboardAssignment {
  id: string
  classroomId: string
  classroomName: string
  title: string
  shapeKey: string
  instructions: string | null
  dueAt: number | null
  status: string
  completed: boolean
}

export interface DashboardClassroom {
  id: string
  name: string
  studentCount: number
  assignmentCount: number
  averagePercent: number | null
}

export interface DashboardSubmission {
  id: string
  studentName?: string | null
  shapeKey: string
  score: number
  total: number
  createdAt: number
}

export interface LearningDashboardData {
  role: DashboardRole
  name: string
  stats: Array<{ label: string; value: string; note: string }>
  classrooms: DashboardClassroom[]
  assignments: DashboardAssignment[]
  submissions: DashboardSubmission[]
  resume: {
    lessonKey: string
    assignmentId: string | null
    currentStepId: string
    percent: number
    href: string
  } | null
}

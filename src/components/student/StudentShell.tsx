import type { ReactNode } from 'react'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { AmbientCanvas } from './AmbientCanvas'
import { StudentChrome } from './StudentChrome'

export function StudentShell({ children, user }: { children: ReactNode; user?: LearningUser | null }) {
  return (
    <div className="student-app-shell">
      <AmbientCanvas />
      <div className="student-app-layer">
        <StudentChrome initialUser={user}>{children}</StudentChrome>
      </div>
    </div>
  )
}

'use client'

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { StudentLearningRecordProvider } from '@/components/learning/StudentLearningRecordTrigger'
import { MobileAppChrome } from './MobileAppChrome'
import { StudentHeader } from './StudentHeader'
import { POLYHEDRON_LESSON_KEYS } from '@/modules/learning/presentation/polyhedronLessonProfile'

const PREVIEW_MODE = process.env.NEXT_PUBLIC_APP_MODE === 'preview'

type StudentSessionValue = {
  user: LearningUser | null
  resolved: boolean
  setUser: (user: LearningUser | null) => void
}

const StudentSessionContext = createContext<StudentSessionValue | null>(null)

export function useStudentSession() {
  return useContext(StudentSessionContext)
}

export function StudentChrome({
  children,
  initialUser = null,
}: {
  children: ReactNode
  initialUser?: LearningUser | null
}) {
  const pathname = usePathname()
  const [user, setUser] = useState<LearningUser | null>(initialUser)
  const [resolved, setResolved] = useState(Boolean(initialUser) || PREVIEW_MODE)
  const lessonKey = pathname.startsWith('/learn/') ? pathname.slice('/learn/'.length) : null
  const immersive = lessonKey === 'cube'
    || (lessonKey !== null && (POLYHEDRON_LESSON_KEYS as readonly string[]).includes(lessonKey))

  useEffect(() => {
    if (!PREVIEW_MODE && !initialUser) {
      fetch('/api/auth/me', { cache: 'no-store' })
        .then((response) => response.ok ? response.json() : { user: null })
        .then((data) => setUser(data.user ?? null))
        .catch(() => setUser(null))
        .finally(() => setResolved(true))
    }

    function onAuthChange(event: Event) {
      setUser((event as CustomEvent<LearningUser | null>).detail ?? null)
      setResolved(true)
    }
    window.addEventListener('learning-auth-change', onAuthChange)
    return () => window.removeEventListener('learning-auth-change', onAuthChange)
  }, [initialUser])

  const session = useMemo(() => ({ user, resolved, setUser }), [resolved, user])

  return (
    <StudentSessionContext.Provider value={session}>
      <StudentLearningRecordProvider studentName={user?.role === 'student' ? user.name : null}>
        <div className={`student-chrome ${immersive ? 'is-immersive' : 'has-mobile-nav'}`}>
          <div className="student-desktop-chrome">
            <StudentHeader user={user} onUserChange={setUser} />
          </div>
          <MobileAppChrome user={user} onUserChange={setUser} immersive={immersive} />
          <div className="student-screen-content">{children}</div>
        </div>
      </StudentLearningRecordProvider>
    </StudentSessionContext.Provider>
  )
}

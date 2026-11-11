'use client'

import { useState } from 'react'
import { PracticalSubmissionManagement } from './PracticalSubmissionManagement'
import { RealWorldSubmissionManagement } from './RealWorldSubmissionManagement'
import type { ManagedClassroomOption, ManagedStudentRow } from './managementWorkspaceModels'

type WorkTab = 'basic_build' | 'creative_build' | 'real_world'

export function StudentWorkManagement({ role, students, classrooms, initialTab = 'basic_build', initialStudentId, initialSubmissionId }: {
  role: 'admin' | 'teacher'
  students: ManagedStudentRow[]
  classrooms: ManagedClassroomOption[]
  initialTab?: WorkTab
  initialStudentId?: string
  initialSubmissionId?: string
}) {
  const [tab, setTab] = useState<WorkTab>(initialTab)
  const [linkedSubmissionId, setLinkedSubmissionId] = useState(initialSubmissionId)
  const selectTab = (next: WorkTab) => { setTab(next); setLinkedSubmissionId(undefined) }
  return <section className="management-student-work">
    <nav className="management-practical-tabs" aria-label="Loại bài làm học sinh">
      <button type="button" className={tab === 'basic_build' ? 'is-active' : ''} aria-current={tab === 'basic_build' ? 'page' : undefined} onClick={() => selectTab('basic_build')}>Thực hành</button>
      <button type="button" className={tab === 'creative_build' ? 'is-active' : ''} aria-current={tab === 'creative_build' ? 'page' : undefined} onClick={() => selectTab('creative_build')}>Sản phẩm sáng tạo</button>
      <button type="button" className={tab === 'real_world' ? 'is-active' : ''} aria-current={tab === 'real_world' ? 'page' : undefined} onClick={() => selectTab('real_world')}>Giải quyết vấn đề thực tiễn</button>
    </nav>
    {tab === 'real_world'
      ? <RealWorldSubmissionManagement role={role} students={students} classrooms={classrooms} initialStudentId={initialStudentId} initialSubmissionId={linkedSubmissionId} />
      : <PracticalSubmissionManagement key={tab} role={role} students={students} classrooms={classrooms} scope={tab} initialStudentId={initialStudentId} initialSubmissionId={linkedSubmissionId} />}
  </section>
}

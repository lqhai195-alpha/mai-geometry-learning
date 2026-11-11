import type { ReactNode } from 'react'
import Link from 'next/link'
import { cookies } from 'next/headers'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { ColorThemeProvider } from '@/components/theme/ColorThemeProvider'
import { COLOR_THEME_COOKIE, parseColorTheme } from '@/modules/theme/colorTheme'
import type { ManagementSection } from './types'
import { ManagementMobileMenu } from './ManagementMobileMenu'

type NavItem = {
  id: ManagementSection
  label: string
  mobileLabel?: string
  adminOnly?: boolean
  icon: ReactNode
}

type NavGroup = {
  label: string
  items: NavItem[]
}

function OverviewIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-3H4v3Zm10-13h6V4h-6v3Z" /></svg> }
function ClassroomIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v13H4V5Zm3 13v2m10-2v2M8 9h8M8 13h5" /></svg> }
function TeacherIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 8 9-4 9 4-9 4-9-4Zm4 2v5c2.8 2 7.2 2 10 0v-5M20 9v6" /></svg> }
function StudentIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3" /><path d="M3.5 19c.4-4 2.2-6 5.5-6s5.1 2 5.5 6M16 7h5M18.5 4.5v5" /></svg> }
function ExamIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v3H7V4ZM5 6h14v14H5V6Zm3 5h8M8 15h5" /></svg> }
function PracticeIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V6l7-3 7 3v13l-7 2-7-2Zm4-9 2 2 4-4M9 16h6" /></svg> }
function StudentWorkIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h11l5 5v9H4V5Zm11 0v5h5M7 14h10M7 17h7" /></svg> }
function QuestionBankIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Zm3 0v13a3 3 0 0 0 3 3M9 8h6M9 12h6" /></svg> }
function SettingsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1A8 8 0 0 0 14.8 6L14.5 3h-5L9.2 6a8 8 0 0 0-1.7 1.1l-2.4-1-2 3.4L5.1 11a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1A8 8 0 0 0 9.2 18l.3 3h5l.3-3a8 8 0 0 0 1.7-1.1l2.4 1 2-3.4-2-1.5c.1-.3.1-.7.1-1Z" /></svg> }
function ArrowIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg> }

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Vận hành',
    items: [
      { id: 'overview', label: 'Tổng quan', icon: <OverviewIcon /> },
    ],
  },
  {
    label: 'Quản lý',
    items: [
      { id: 'teachers', label: 'Giáo viên', adminOnly: true, icon: <TeacherIcon /> },
      { id: 'classrooms', label: 'Lớp học', icon: <ClassroomIcon /> },
      { id: 'students', label: 'Học sinh', icon: <StudentIcon /> },
    ],
  },
  {
    label: 'Hoạt động học',
    items: [
      { id: 'student-work', label: 'Bài làm học sinh', mobileLabel: 'Bài làm', icon: <StudentWorkIcon /> },
      { id: 'exams', label: 'Bài kiểm tra', mobileLabel: 'Kiểm tra', icon: <ExamIcon /> },
      { id: 'practice', label: 'Tự luyện', icon: <PracticeIcon /> },
      { id: 'question-bank', label: 'Kho đề', icon: <QuestionBankIcon /> },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { id: 'settings', label: 'Năm học & thiết lập', adminOnly: true, icon: <SettingsIcon /> },
    ],
  },
]

export async function ManagementShell({
  children,
  user,
  activeSection,
}: {
  children: ReactNode
  user: LearningUser
  activeSection: ManagementSection
}) {
  const cookieStore = await cookies()
  const initialTheme = parseColorTheme(cookieStore.get(COLOR_THEME_COOKIE)?.value)
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.adminOnly || user.role === 'admin'),
  })).filter((group) => group.items.length > 0)
  const roleLabel = user.role === 'admin' ? 'Quản trị viên' : 'Giáo viên'
  const primarySections: ManagementSection[] = user.role === 'admin'
    ? ['overview', 'teachers', 'classrooms', 'students', 'question-bank']
    : ['overview', 'classrooms', 'students', 'exams', 'question-bank']
  const primaryItems = visibleGroups.flatMap((group) => group.items).filter((item) => primarySections.includes(item.id))
  const activeItem = visibleGroups.flatMap((group) => group.items).find((item) => item.id === activeSection)

  return (
    <ColorThemeProvider initialTheme={initialTheme}>
      <div className="management-app-shell">
        <aside className="management-sidebar">
          <Link className="management-brand" href="/dashboard" aria-label="Hình khối trong thực tiễn - về trang học">
            <span aria-hidden="true"><i /><i /><i /></span>
            <strong>HÌNH KHỐI TRONG THỰC TIỄN</strong>
          </Link>
          <nav className="management-nav" aria-label="Điều hướng quản lý">
            {visibleGroups.map((group) => (
              <section key={group.label} className="management-nav-group">
                <h2>{group.label}</h2>
                {group.items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/management?section=${item.id}`}
                    prefetch={false}
                    className={activeSection === item.id ? 'is-active' : ''}
                    aria-current={activeSection === item.id ? 'page' : undefined}
                  >
                    <span className="management-nav-icon">{item.icon}</span>
                    <span><b>{item.label}</b></span>
                  </Link>
                ))}
              </section>
            ))}
          </nav>
          <footer className="management-sidebar-footer">
            <span aria-hidden="true">{user.name.trim().slice(0, 1).toUpperCase()}</span>
            <div><strong>{user.name}</strong><small>{roleLabel} · @{user.username}</small></div>
            <Link href="/dashboard" aria-label="Trở lại không gian học"><ArrowIcon /></Link>
          </footer>
        </aside>
        <div className="management-stage">
          <header className="management-mobile-header">
            <Link href="/dashboard" aria-label="Về không gian học"><span aria-hidden="true"><i /><i /><i /></span><b><small>{roleLabel}</small>{activeItem?.label ?? 'Quản lý'}</b></Link>
            <ManagementMobileMenu>
                <header><div><strong>Không gian quản lý</strong><small>{roleLabel} · {user.name}</small></div></header>
                <nav aria-label="Điều hướng quản lý trên thiết bị nhỏ">
                  {visibleGroups.map((group) => (
                    <section key={group.label}>
                      <h2>{group.label}</h2>
                      {group.items.map((item) => (
                        <Link key={item.id} href={`/management?section=${item.id}`} prefetch={false} className={activeSection === item.id ? 'is-active' : ''} aria-current={activeSection === item.id ? 'page' : undefined}>
                          <span>{item.icon}</span><div><b>{item.label}</b></div>
                        </Link>
                      ))}
                    </section>
                  ))}
                </nav>
                <Link className="management-mobile-return" href="/dashboard">Trở lại không gian học <ArrowIcon /></Link>
            </ManagementMobileMenu>
          </header>
          <div className="management-content">{children}</div>
          <nav className="management-mobile-bottom-nav" aria-label="Truy cập nhanh quản lý">
            {primaryItems.map((item) => (
              <Link key={item.id} href={`/management?section=${item.id}`} prefetch={false} className={activeSection === item.id ? 'is-active' : ''} aria-current={activeSection === item.id ? 'page' : undefined}>
                {item.icon}<span>{item.mobileLabel ?? item.label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </ColorThemeProvider>
  )
}

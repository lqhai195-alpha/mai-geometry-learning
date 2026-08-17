import type { ReactNode } from 'react'
import { cookies } from 'next/headers'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { ColorThemeProvider } from '@/components/theme/ColorThemeProvider'
import { COLOR_THEME_COOKIE, parseColorTheme } from '@/modules/theme/colorTheme'
import type { ManagementSection } from './types'

type NavItem = {
  id: ManagementSection
  label: string
  description: string
  adminOnly?: boolean
  icon: ReactNode
}

function OverviewIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-3H4v3Zm10-13h6V4h-6v3Z" /></svg> }
function ClassroomIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v13H4V5Zm3 13v2m10-2v2M8 9h8M8 13h5" /></svg> }
function TeacherIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 8 9-4 9 4-9 4-9-4Zm4 2v5c2.8 2 7.2 2 10 0v-5M20 9v6" /></svg> }
function StudentIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3" /><path d="M3.5 19c.4-4 2.2-6 5.5-6s5.1 2 5.5 6M16 7h5M18.5 4.5v5" /></svg> }
function ExamIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v3H7V4ZM5 6h14v14H5V6Zm3 5h8M8 15h5" /></svg> }
function PracticeIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V6l7-3 7 3v13l-7 2-7-2Zm4-9 2 2 4-4M9 16h6" /></svg> }
function SettingsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1A8 8 0 0 0 14.8 6L14.5 3h-5L9.2 6a8 8 0 0 0-1.7 1.1l-2.4-1-2 3.4L5.1 11a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1A8 8 0 0 0 9.2 18l.3 3h5l.3-3a8 8 0 0 0 1.7-1.1l2.4 1 2-3.4-2-1.5c.1-.3.1-.7.1-1Z" /></svg> }
function ArrowIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg> }

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Tổng quan', description: 'Nhịp vận hành hôm nay', icon: <OverviewIcon /> },
  { id: 'classrooms', label: 'Lớp học', description: 'Năm học và phân lớp', icon: <ClassroomIcon /> },
  { id: 'teachers', label: 'Giáo viên', description: 'Tài khoản và phụ trách', adminOnly: true, icon: <TeacherIcon /> },
  { id: 'students', label: 'Học sinh', description: 'Danh sách và hỗ trợ', icon: <StudentIcon /> },
  { id: 'exams', label: 'Vào thi', description: 'Tiến độ và kết quả thi', icon: <ExamIcon /> },
  { id: 'practice', label: 'Luyện tập', description: 'Theo dõi lượt tự luyện', icon: <PracticeIcon /> },
  { id: 'settings', label: 'Thiết lập', description: 'Năm học và vận hành', icon: <SettingsIcon /> },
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
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || user.role === 'admin')
  const roleLabel = user.role === 'admin' ? 'Quản trị viên' : 'Giáo viên'

  return (
    <ColorThemeProvider initialTheme={initialTheme}>
      <div className="management-app-shell">
        <aside className="management-sidebar">
          <a className="management-brand" href="/dashboard" aria-label="Hình học 3D - về trang học">
            <span aria-hidden="true"><i /><i /><i /></span>
            <strong>Hình học 3D</strong>
            <small>Không gian quản lý</small>
          </a>
          <nav className="management-nav" aria-label="Điều hướng quản lý">
            {visibleItems.map((item) => (
              <a
                key={item.id}
                href={`/management?section=${item.id}`}
                className={activeSection === item.id ? 'is-active' : ''}
                aria-current={activeSection === item.id ? 'page' : undefined}
              >
                <span className="management-nav-icon">{item.icon}</span>
                <span><b>{item.label}</b><small>{item.description}</small></span>
                <ArrowIcon />
              </a>
            ))}
          </nav>
          <footer className="management-sidebar-footer">
            <span aria-hidden="true">{user.name.trim().slice(0, 1).toUpperCase()}</span>
            <div><strong>{user.name}</strong><small>{roleLabel} · @{user.username}</small></div>
            <a href="/dashboard" aria-label="Trở lại không gian học"><ArrowIcon /></a>
          </footer>
        </aside>
        <div className="management-stage">
          <header className="management-mobile-header">
            <a href="/dashboard"><span aria-hidden="true"><i /><i /><i /></span><b>Hình học 3D</b></a>
            <small>{roleLabel}</small>
          </header>
          <nav className="management-mobile-nav" aria-label="Điều hướng quản lý trên thiết bị nhỏ">
            {visibleItems.map((item) => (
              <a key={item.id} href={`/management?section=${item.id}`} className={activeSection === item.id ? 'is-active' : ''} aria-current={activeSection === item.id ? 'page' : undefined}>
                {item.icon}<span>{item.label}</span>
              </a>
            ))}
          </nav>
          <div className="management-content">{children}</div>
        </div>
      </div>
    </ColorThemeProvider>
  )
}

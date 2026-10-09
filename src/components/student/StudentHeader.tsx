'use client'

import { usePathname } from 'next/navigation'
import { Button, Dialog, DialogTrigger, Popover } from 'react-aria-components'
import { AuthRolePanel, type LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { GeometryBrandMark } from '@/components/brand/GeometryBrandMark'

const PREVIEW_MODE = process.env.NEXT_PUBLIC_APP_MODE === 'preview'

export function StudentHeader({
  user,
  onUserChange,
}: {
  user: LearningUser | null
  onUserChange: (user: LearningUser | null) => void
}) {
  const pathname = usePathname()
  const isHome = pathname === '/dashboard'
  const isExams = pathname.startsWith('/exams')
  const isPractice = pathname.startsWith('/practice')

  return (
    <header className="student-header">
      <a href="/dashboard" className="student-brand" aria-label="Hình khối trong thực tiễn - trang Hôm nay học gì">
        <GeometryBrandMark className="student-brand-mark" />
        <span>
          <b>HÌNH KHỐI TRONG THỰC TIỄN</b>
        </span>
      </a>

      <nav className="student-nav" aria-label="Điều hướng chính">
        <a href="/dashboard" className={isHome ? 'is-active' : ''} aria-current={isHome ? 'page' : undefined}>Hôm nay học gì</a>
        {user?.role === 'student' && <>
          <a href="/practice" className={isPractice ? 'is-active' : ''} aria-current={isPractice ? 'page' : undefined}>Hôm nay luyện tập gì</a>
          <a href="/exams" className={isExams ? 'is-active' : ''} aria-current={isExams ? 'page' : undefined}>Hôm nay kiểm tra gì</a>
        </>}
      </nav>

      {PREVIEW_MODE ? (
        <span className="student-preview-label">Chế độ công khai</span>
      ) : (
        <DialogTrigger>
          <Button id="student-account-trigger" className="student-account-button student-account-trigger">
            <span aria-hidden="true">{user?.name.trim().slice(0, 1).toUpperCase() || '?'}</span>
            <b>{user?.name || 'Đăng nhập'}</b>
          </Button>
          <Popover className="student-account-panel" placement="bottom end" offset={10}>
            <Dialog aria-label="Tài khoản">
              {({ close }) => (
                <AuthRolePanel user={user} onUserChange={onUserChange} onOpenLearningRecord={close} />
              )}
            </Dialog>
          </Popover>
        </DialogTrigger>
      )}
    </header>
  )
}

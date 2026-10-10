'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { Button, Dialog, DialogTrigger, Modal, ModalOverlay } from 'react-aria-components'
import { AuthRolePanel, type LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { GeometryBrandMark } from '@/components/brand/GeometryBrandMark'

const PREVIEW_MODE = process.env.NEXT_PUBLIC_APP_MODE === 'preview'

function TodayIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5 12 4l8 5.5v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1Z" /></svg>
}

function ExamIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16H6zM9 8h6M9 12h6M9 16h3" /><path d="m15 16 1.5 1.5L20 14" /></svg>
}

function PracticeIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v14H5zM8 9h8M8 13h5" /><path d="m14.5 16 1.5 1.5 3-3" /></svg>
}

function AccountIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" /><path d="M4.5 20c.8-3.8 3.3-5.7 7.5-5.7s6.7 1.9 7.5 5.7" /></svg>
}

function ManagementIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM8 9h8M8 13h5M8 17h3" /></svg>
}

export function MobileAppChrome({
  user,
  onUserChange,
  immersive,
}: {
  user: LearningUser | null
  onUserChange: (user: LearningUser | null) => void
  immersive: boolean
}) {
  const pathname = usePathname()
  const isHome = pathname === '/dashboard'
  const isExams = pathname.startsWith('/exams')
  const isPractice = pathname.startsWith('/practice')
  const pageLabel = isHome ? 'Hôm nay học gì' : isExams ? 'Hôm nay kiểm tra gì' : isPractice ? 'Hôm nay luyện tập gì' : 'Không gian học tập'
  const profileLabel = user?.role === 'admin'
    ? 'Quản trị hệ thống'
    : user?.role === 'teacher'
      ? 'Hồ sơ giáo viên'
      : user?.role === 'student'
        ? 'Hồ sơ học tập'
        : 'Tài khoản'

  if (immersive) return null

  return (
    <div className="student-mobile-chrome">
      <header className="student-mobile-appbar">
        <Link href="/dashboard" className="student-mobile-brand" aria-label="Hình khối trong thực tiễn">
          <GeometryBrandMark className="student-brand-mark" />
          <span><b>Hình khối 3D</b><small>{pageLabel}</small></span>
        </Link>
        {PREVIEW_MODE ? <span className="student-mobile-preview">Công khai</span> : <span className="student-mobile-avatar" aria-hidden="true">{user?.name.trim().slice(0, 1).toUpperCase() || '?'}</span>}
      </header>

      <nav className="student-mobile-bottom-nav" aria-label="Điều hướng ứng dụng">
        <Link href="/dashboard" className={isHome ? 'is-active' : ''} aria-current={isHome ? 'page' : undefined}>
          <TodayIcon /><span>Học</span>
        </Link>
        {user?.role === 'student' && <Link href="/exams" className={isExams ? 'is-active' : ''} aria-current={isExams ? 'page' : undefined}>
          <ExamIcon /><span>Kiểm tra</span>
        </Link>}
        {user?.role === 'student' && <Link href="/practice" className={isPractice ? 'is-active' : ''} aria-current={isPractice ? 'page' : undefined}>
          <PracticeIcon /><span>Tự luyện</span>
        </Link>}
        {(user?.role === 'teacher' || user?.role === 'admin') && <Link href="/management" aria-label="Mở không gian quản lý">
          <ManagementIcon /><span>Quản lý</span>
        </Link>}
        <DialogTrigger>
          <Button className="student-mobile-account-tab"><AccountIcon /><span>Tài khoản</span></Button>
          <AnimatePresence>
            <ModalOverlay isDismissable className="student-mobile-account-overlay">
              <Modal className="student-mobile-account-modal">
                <Dialog aria-label="Tài khoản" className="student-mobile-account-dialog">
                  {({ close }) => (
                    <motion.div initial={{ y: 44, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 44, opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 38 }}>
                      <div className="student-mobile-sheet-heading">
                        <span aria-hidden="true" />
                        <div><small>{profileLabel}</small><h2>Tài khoản</h2></div>
                        <Button onPress={close} aria-label="Đóng bảng tài khoản">×</Button>
                      </div>
                      <AuthRolePanel user={user} onUserChange={onUserChange} onOpenLearningRecord={close} />
                    </motion.div>
                  )}
                </Dialog>
              </Modal>
            </ModalOverlay>
          </AnimatePresence>
        </DialogTrigger>
      </nav>
    </div>
  )
}

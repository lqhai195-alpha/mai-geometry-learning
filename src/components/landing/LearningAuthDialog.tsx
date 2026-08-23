'use client'

import { useEffect, useRef, useState } from 'react'
import { AuthRolePanel, type LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { GeometryBrandMark } from '@/components/brand/GeometryBrandMark'

export function LearningAuthDialog({
  user,
  nextPath,
  autoOpen,
}: {
  user: LearningUser | null
  nextPath: string | null
  autoOpen: boolean
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [currentUser, setCurrentUser] = useState(user)

  function openDialog() {
    if (currentUser) {
      const destination = currentUser.mustChangePassword
        ? '/change-password'
        : nextPath ?? '/dashboard'
      window.location.assign(destination)
      return
    }
    dialogRef.current?.showModal()
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (autoOpen && !currentUser && dialog && !dialog.open) dialog.showModal()

    const onOpen = () => openDialog()
    window.addEventListener('open-learning-auth', onOpen)
    return () => window.removeEventListener('open-learning-auth', onOpen)
    // Initial query state should open only once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="landing-auth-dialog"
      aria-labelledby="landing-auth-title"
      aria-describedby="landing-auth-description"
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current?.close()
      }}
    >
      <div className="landing-auth-sheet">
        <button type="button" className="landing-auth-close" aria-label="Đóng cửa sổ đăng nhập" onClick={() => dialogRef.current?.close()}>×</button>
        <div className="landing-auth-heading">
          <GeometryBrandMark className="landing-brand-mark" />
          <div>
            <p>HÌNH KHỐI TRONG THỰC TIỄN</p>
            <h2 id="landing-auth-title">Đăng nhập để bắt đầu</h2>
          </div>
        </div>
        <p id="landing-auth-description" className="landing-auth-description">Thầy cô và quản trị viên đăng nhập bằng tài khoản đã cấp. Học sinh có thể đăng ký bằng mã giáo viên.</p>
        <AuthRolePanel
          user={currentUser}
          onUserChange={setCurrentUser}
          nextPath={nextPath}
          variant="dialog"
        />
      </div>
    </dialog>
  )
}

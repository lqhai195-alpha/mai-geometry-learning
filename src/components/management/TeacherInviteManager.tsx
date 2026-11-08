'use client'

import { useEffect, useState } from 'react'

type Invite = {
  id: string
  classroomName: string | null
  effectiveStatus: string
  maxUses: number
  useCount: number
  expiresAt: number
  createdAt: number
}

const statusLabel: Record<string, string> = {
  active: 'Còn hiệu lực', expired: 'Hết hạn', exhausted: 'Hết lượt', revoked: 'Đã thu hồi',
}

export function TeacherInviteManager({ teacher, refreshKey, onClose, onCreate }: {
  teacher: { id: string; name: string }
  refreshKey: number
  onClose: () => void
  onCreate: () => void
}) {
  const [invites, setInvites] = useState<Invite[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    void fetch(`/api/management/teachers/${teacher.id}/invites`, { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.error ?? 'Không tải được mã mời.')
        if (!cancelled) setInvites(data.invites ?? [])
      })
      .catch((reason) => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Không tải được mã mời.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [teacher.id, refreshKey, retry])

  async function revoke(inviteId: string) {
    setBusyId(inviteId)
    setError(null)
    try {
      const response = await fetch(`/api/management/teachers/${teacher.id}/invites/${inviteId}/revoke`, { method: 'POST' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa thu hồi được mã mời.')
      setInvites((current) => current.map((invite) => invite.id === inviteId ? { ...invite, effectiveStatus: 'revoked' } : invite))
      setConfirmId(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa thu hồi được mã mời.')
    } finally { setBusyId(null) }
  }

  return <section className="management-invite-manager" aria-label={`Mã mời của ${teacher.name}`}>
    <header><div><span>Mã mời học sinh</span><h2>{teacher.name}</h2><p>Mã chỉ hiển thị một lần khi tạo. Tại đây có thể kiểm tra lượt dùng và thu hồi mã gửi nhầm.</p></div><button type="button" onClick={onClose}>Đóng</button></header>
    <div className="management-row-actions"><button type="button" onClick={onCreate}>Tạo mã mời mới</button></div>
    {error && <p className="management-inline-error" role="alert">{error}<button type="button" onClick={() => setRetry((value) => value + 1)}>Thử lại</button></p>}
    {loading ? <div className="management-list-skeleton"><i /><i /></div> : invites.length === 0 ? <p>Chưa có mã mời nào.</p> : <div className="management-invite-list">
      {invites.map((invite) => <article key={invite.id}>
        <div><strong>{invite.classroomName ? `Lớp ${invite.classroomName}` : 'Mã mời theo giáo viên'}</strong><small>Tạo {new Date(invite.createdAt * 1000).toLocaleDateString('vi-VN')} · Hết hạn {new Date(invite.expiresAt * 1000).toLocaleDateString('vi-VN')}</small></div>
        <span data-status={invite.effectiveStatus}>{statusLabel[invite.effectiveStatus] ?? invite.effectiveStatus}</span>
        <span>Đã dùng {invite.useCount}/{invite.maxUses}</span>
        {invite.effectiveStatus === 'active' && (confirmId === invite.id
          ? <div className="management-row-actions"><span>Thu hồi ngay?</span><button type="button" onClick={() => setConfirmId(null)}>Hủy</button><button type="button" disabled={busyId === invite.id} onClick={() => void revoke(invite.id)}>{busyId === invite.id ? 'Đang thu hồi...' : 'Xác nhận'}</button></div>
          : <button type="button" onClick={() => setConfirmId(invite.id)}>Thu hồi</button>)}
      </article>)}
    </div>}
  </section>
}

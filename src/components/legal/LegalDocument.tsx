import Link from 'next/link'
import type { ReactNode } from 'react'
import { GeometryBrandMark } from '@/components/brand/GeometryBrandMark'

export function LegalDocument({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string
  title: string
  intro: string
  children: ReactNode
}) {
  return (
    <main id="main-content" className="legal-page">
      <header className="legal-header">
        <Link href="/" className="legal-brand" aria-label="Về trang chủ Hình khối trong thực tiễn">
          <GeometryBrandMark className="legal-brand-mark" />
          <span><b>HÌNH KHỐI TRONG THỰC TIỄN</b></span>
        </Link>
        <Link href="/" className="legal-home-link">Về trang chủ</Link>
      </header>

      <article className="legal-document">
        <div className="legal-title-block">
          <p>{eyebrow}</p>
          <h1>{title}</h1>
          <p>{intro}</p>
          <time dateTime="2026-08-15">Cập nhật lần cuối: 15/08/2026</time>
        </div>
        <div className="legal-content">{children}</div>
      </article>
    </main>
  )
}

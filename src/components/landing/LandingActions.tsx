'use client'

export function LandingAuthButton({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event('open-learning-auth'))}
    >
      Bắt đầu học <span aria-hidden="true">→</span>
    </button>
  )
}

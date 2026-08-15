export function GeometryBrandMark({ className = '' }: { className?: string }) {
  return (
    <span className={`geometry-brand-mark ${className}`.trim()} aria-hidden="true">
      <svg viewBox="0 0 48 48" focusable="false">
        <path className="geometry-brand-face geometry-brand-face-top" d="M24 5 42 15 24 25 6 15Z" />
        <path className="geometry-brand-face geometry-brand-face-side" d="m24 25 18-10v19L24 44Z" />
        <path className="geometry-brand-lines" d="M24 5 42 15v19L24 44 6 34V15L24 5Zm0 20L6 15m18 10 18-10M24 25v19" />
        <circle className="geometry-brand-node" cx="42" cy="15" r="2.6" />
      </svg>
    </span>
  )
}

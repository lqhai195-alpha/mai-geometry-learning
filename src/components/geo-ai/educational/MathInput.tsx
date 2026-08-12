'use client'

/**
 * MathInput — MathLive WYSIWYG editor that outputs LaTeX.
 *
 * Usage:
 *   <MathInput value={latex} onChange={setLatex} placeholder="Nhập công thức…" />
 *
 * Emits the raw LaTeX string on every change.
 * Renders a KaTeX live preview below the editor.
 */

import { useEffect, useRef, useState } from 'react'
import katex from 'katex'

// Lazy-load MathLive's custom element only on the client
let mathliveDefined = false
function ensureMathLive() {
  if (mathliveDefined) return
  mathliveDefined = true
  import('mathlive').then(({ MathfieldElement }) => {
    if (!customElements.get('math-field')) {
      customElements.define('math-field', MathfieldElement)
    }
  })
}

// ─── Inline LaTeX parser ──────────────────────────────────────────────────────
// Splits a string like "Tính S = $\frac{bh}{2}$ khi b=4" into segments.
export type Segment = { type: 'text'; content: string } | { type: 'math'; content: string; display: boolean }

export function parseInlineLatex(raw: string): Segment[] {
  // Match $$...$$ (display) and $...$ (inline)
  const segments: Segment[] = []
  const pattern = /\$\$([^$]+)\$\$|\$([^$\n]+)\$/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', content: raw.slice(lastIndex, match.index) })
    }
    if (match[1] !== undefined) {
      segments.push({ type: 'math', content: match[1], display: true })
    } else {
      segments.push({ type: 'math', content: match[2] ?? '', display: false })
    }
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < raw.length) {
    segments.push({ type: 'text', content: raw.slice(lastIndex) })
  }
  return segments.length > 0 ? segments : [{ type: 'text', content: raw }]
}

// ─── KaTeX safe render ────────────────────────────────────────────────────────
function renderKatex(latex: string, display: boolean): string {
  try {
    return katex.renderToString(latex, {
      displayMode: display,
      throwOnError: false,
      errorColor: '#f87171',
    })
  } catch {
    return `<span style="color:#f87171">[lỗi LaTeX]</span>`
  }
}

// ─── MathInput ────────────────────────────────────────────────────────────────
interface MathInputProps {
  /** Current LaTeX string */
  value: string
  onChange: (latex: string) => void
  placeholder?: string
  /** If true, show a live KaTeX preview below the editor */
  showPreview?: boolean
  /** Additional className for the wrapper */
  className?: string
  /** For the student answer input — smaller, inline */
  compact?: boolean
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      'math-field': any
    }
  }
}

export function MathInput({
  value,
  onChange,
  placeholder = 'Nhập công thức LaTeX…',
  showPreview = true,
  className = '',
  compact = false,
}: MathInputProps) {
  const fieldRef = useRef<HTMLElement | null>(null)
  const [ready, setReady] = useState(false)

  // Ensure MathLive custom element is registered
  useEffect(() => {
    ensureMathLive()
    const t = setTimeout(() => setReady(true), 80)
    return () => clearTimeout(t)
  }, [])

  // Sync external value → math-field (avoid feedback loops)
  useEffect(() => {
    const el = fieldRef.current as (HTMLElement & { value?: string }) | null
    if (!el || !ready) return
    if (el.value !== value) el.value = value
  }, [value, ready])

  // Listen to math-field input events
  useEffect(() => {
    const el = fieldRef.current as (HTMLElement & { value?: string }) | null
    if (!el || !ready) return
    const handler = () => {
      const v = (el as HTMLElement & { value: string }).value ?? ''
      onChange(v)
    }
    el.addEventListener('input', handler)
    return () => el.removeEventListener('input', handler)
  }, [ready, onChange])

  const formattedPlaceholder = placeholder
    ? (placeholder.startsWith('\\') ? placeholder : `\\text{${placeholder}}`)
    : undefined;

  const previewHtml = value.trim() ? renderKatex(value, !compact) : ''

  return (
    <div className={`math-input-wrapper ${className}`}>
      {/* MathLive field */}
      <div
        className={`math-field-container ${compact ? 'math-field-compact' : 'math-field-full'}`}
      >
        {ready ? (
          // @ts-expect-error — custom element
          <math-field
            ref={fieldRef}
            style={{
              display: 'block',
              width: '100%',
              fontFamily: 'inherit',
              fontSize: compact ? '14px' : '16px',
              '--hue': '220',
              '--keyboard-toolbar-background': '#f8fafc',
              '--keyboard-background': '#ffffff',
              '--keyboard-key-background': '#f1f5f9',
              '--keyboard-key-background-hover': '#e2e8f0',
              '--keyboard-key-color': '#1e293b',
            } as React.CSSProperties}
            placeholder={formattedPlaceholder}
            default-mode={compact ? 'inline-math' : 'math'}
            value={value}
          />
        ) : (
          <div className="math-field-loading">Đang tải editor…</div>
        )}
      </div>

      {/* Live KaTeX preview */}
      {showPreview && previewHtml && (
        <div className="math-preview">
          <span className="math-preview-label">Xem trước:</span>
          <div
            className="math-preview-content"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        </div>
      )}

      <style>{`
        .math-input-wrapper {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .math-field-full math-field,
        .math-field-compact math-field {
          border-radius: 8px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #1e293b;
          padding: 8px 12px;
          outline: none;
          transition: border-color 0.2s;
          min-height: 44px;
        }

        /* Fix math-field placeholder font styling and spaces */
        math-field::part(placeholder) {
          font-style: normal !important;
          font-family: system-ui, -apple-system, sans-serif !important;
          color: #94a3b8 !important;
          opacity: 0.8;
        }

        .math-field-full math-field:focus-within {
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99,102,241,0.15);
        }

        .math-field-compact math-field {
          padding: 6px 10px;
          border-color: #cbd5e1;
        }

        .math-field-compact math-field:focus-within {
          border-color: #6366f1;
        }

        .math-field-loading {
          color: #64748b;
          font-size: 13px;
          padding: 10px;
          text-align: center;
          border: 1px dashed #cbd5e1;
          border-radius: 8px;
        }

        .math-preview {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 12px;
          background: rgba(99,102,241,0.06);
          border: 1px solid rgba(99,102,241,0.15);
          border-radius: 8px;
          flex-wrap: wrap;
        }

        .math-preview-label {
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #6366f1;
          flex-shrink: 0;
        }

        .math-preview-content {
          flex: 1;
          color: #1e293b;
          overflow-x: auto;
        }

        .math-preview-content .katex { font-size: 1.05em; }
        .math-preview-content .katex-display { margin: 4px 0; }
      `}</style>
    </div>
  )
}

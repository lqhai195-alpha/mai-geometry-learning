'use client'

/**
 * MathPrompt — renders a question prompt that may contain mixed text + LaTeX.
 *
 * Supports:
 *   - Inline math:   $\frac{b \cdot h}{2}$
 *   - Display math:  $$E = mc^2$$
 *   - Plain text: mixed freely with math
 *
 * Usage:
 *   <MathPrompt index={1} text="Tính $\frac{bh}{2}$ khi b=4, h=6" />
 */

import katex from 'katex'
import { parseInlineLatex } from './MathInput'

function renderKatex(latex: string, display: boolean): string {
  try {
    return katex.renderToString(latex, {
      displayMode: display,
      throwOnError: false,
      errorColor: '#f87171',
      trust: true,
    })
  } catch {
    return `<span style="color:#f87171">[lỗi LaTeX]</span>`
  }
}

function TextWithBlanks({ text }: { text: string }) {
  const parts = text.split('[[blank]]')
  if (parts.length === 1) return text
  return parts.map((part, index) => (
    <span key={`${index}-${part}`}>
      {part}
      {index < parts.length - 1 && <span className="question-inline-blank" aria-label="Ô trống">ô trống</span>}
    </span>
  ))
}

interface MathPromptProps {
  /** 1-based question index */
  index?: number
  text: string
  className?: string
}

export function MathPrompt({ index, text, className = '' }: MathPromptProps) {
  const segments = parseInlineLatex(text)
  const hasOnlyText = segments.every((s) => s.type === 'text')

  // If no LaTeX at all, render as plain text (fast path)
  if (hasOnlyText) {
    return (
      <p className={`font-medium leading-relaxed ${className}`}>
        {index !== undefined && <span className="mr-1">{index}.</span>}
        <TextWithBlanks text={text} />
      </p>
    )
  }

  // Mixed render
  return (
    <p className={`font-medium leading-relaxed ${className}`}>
      {index !== undefined && <span className="mr-1">{index}.</span>}
      {segments.map((seg, i) => {
        if (seg.type === 'text') {
          return <span key={i}><TextWithBlanks text={seg.content} /></span>
        }
        // math segment
        const html = renderKatex(seg.content, seg.display)
        return (
          <span
            key={i}
            className={seg.display ? 'math-prompt-display' : undefined}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )
      })}
      <style>{`
        .math-prompt-display {
          display: block;
          text-align: center;
          margin: 8px 0;
          overflow-x: auto;
        }
        .math-prompt-display .katex-display { margin: 0; }
      `}</style>
    </p>
  )
}

export function MathSpan({ text, className = '' }: { text: string; className?: string }) {
  const segments = parseInlineLatex(text)
  const hasOnlyText = segments.every((s) => s.type === 'text')

  if (hasOnlyText) {
    return <span className={className}><TextWithBlanks text={text} /></span>
  }

  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.type === 'text') {
          return <span key={i}><TextWithBlanks text={seg.content} /></span>
        }
        const html = renderKatex(seg.content, seg.display)
        return (
          <span
            key={i}
            className={seg.display ? 'inline-block text-center mx-1 overflow-x-auto' : undefined}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )
      })}
    </span>
  )
}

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
import React from 'react'
import { LessonMathText } from '@/components/learning/LessonMath'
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
  if (parts.length === 1) return <LessonMathText text={text} />
  return parts.map((part, index) => (
    <span key={`${index}-${part}`}>
      <LessonMathText text={part} />
      {index < parts.length - 1 && <span className="question-inline-blank" aria-label="Ô trống">ô trống</span>}
    </span>
  ))
}

function MathWithBlanks({ latex, display }: { latex: string; display: boolean }) {
  const parts = latex.split('[[blank]]')
  if (parts.length === 1) {
    return (
      <span
        className={display ? 'math-prompt-display' : undefined}
        dangerouslySetInnerHTML={{ __html: renderKatex(latex, display) }}
      />
    )
  }

  return (
    <span className={display ? 'math-prompt-display math-prompt-with-blank' : 'math-prompt-with-blank'}>
      {parts.map((part, index) => (
        <span key={`${index}-${part}`}>
          {part && <span dangerouslySetInnerHTML={{ __html: renderKatex(part, false) }} />}
          {index < parts.length - 1 && <span className="question-inline-blank" aria-label="Ô trống">ô trống</span>}
        </span>
      ))}
    </span>
  )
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
        return <MathWithBlanks key={i} latex={seg.content} display={seg.display} />
      })}
      <style>{`
        .math-prompt-display {
          display: block;
          text-align: center;
          margin: 8px 0;
          overflow-x: auto;
        }
        .math-prompt-display .katex-display { margin: 0; }
        .math-prompt-with-blank { align-items: baseline; }
        .math-prompt-display.math-prompt-with-blank { display: flex; justify-content: center; }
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
        return <MathWithBlanks key={i} latex={seg.content} display={seg.display} />
      })}
    </span>
  )
}

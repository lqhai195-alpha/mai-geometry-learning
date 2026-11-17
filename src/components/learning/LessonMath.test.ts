import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LessonMath, LessonMathText, plainMathToLatex } from './LessonMath'

describe('lesson math', () => {
  it('stacks fractions and places the base label below S', () => {
    const html = renderToStaticMarkup(createElement(LessonMath, { text: 'V = (1/3)Sđáy.h' }))
    expect(plainMathToLatex('V = (1/3)Sđáy.h')).toBe('V = \\dfrac{1}{3}S_{\\text{đáy}}\\cdot h')
    expect(plainMathToLatex('(a+b)/2')).toBe('\\dfrac{a+b}{2}')
    expect(html).toContain('mfrac')
    expect(html).toContain('msub')
    expect(html).toContain('đáy')
  })

  it('formats numeric and symbolic fractions inside worked-solution prose', () => {
    const html = renderToStaticMarkup(createElement(LessonMathText, { text: 'Sđáy = 1/2 × 6 × 5 cm²; tỉ lệ a/b.' }))
    expect(html).toContain('mfrac')
    expect(html).toContain('msub')
    expect(html).toContain('\\dfrac{a}{b}')
  })
})

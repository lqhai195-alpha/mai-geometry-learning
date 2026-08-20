import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MathPrompt } from './MathPrompt'

describe('MathPrompt', () => {
  it('renders a choice blank inside an inline LaTeX segment as an underlined blank', () => {
    const html = renderToStaticMarkup(createElement(MathPrompt, { text: 'Thể tích là $V=[[blank]]$.' }))

    expect(html).not.toContain('[[blank]]')
    expect(html).toContain('question-inline-blank')
    expect(html).toContain('aria-label="Ô trống"')
  })
})

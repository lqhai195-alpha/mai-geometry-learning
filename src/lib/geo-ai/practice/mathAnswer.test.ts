import { describe, expect, it } from 'vitest'
import { isEquivalentMathAnswer, normalizeMathAnswer } from './mathAnswer'

describe('math answer normalization', () => {
  it('accepts caret exponent for unicode squared answers', () => {
    expect(isEquivalentMathAnswer('6a^2', '6a²')).toBe(true)
    expect(isEquivalentMathAnswer('6a^{2}', '6a²')).toBe(true)
  })

  it('ignores common multiplication symbols and spaces', () => {
    expect(isEquivalentMathAnswer('6*a^2', '6a²')).toBe(true)
    expect(isEquivalentMathAnswer('6 × a²', '6a^2')).toBe(true)
    expect(isEquivalentMathAnswer('2 * (a + b) * h', '2(a+b)h')).toBe(true)
    expect(isEquivalentMathAnswer('2\\cdot(a+b)\\times h', '2(a+b)h')).toBe(true)
  })

  it('normalizes first-power variables', () => {
    expect(isEquivalentMathAnswer('a^1b', 'ab')).toBe(true)
    expect(isEquivalentMathAnswer('2a^1h', '2ah')).toBe(true)
  })

  it('keeps genuinely different formulas different', () => {
    expect(isEquivalentMathAnswer('4a^2', '6a²')).toBe(false)
    expect(isEquivalentMathAnswer('2(a+b)', '2(a+b)h')).toBe(false)
    expect(isEquivalentMathAnswer('314', '3.14')).toBe(false)
    expect(isEquivalentMathAnswer('23', '2×3')).toBe(false)
  })

  it('accepts equivalent polynomial forms without evaluating user code', () => {
    expect(isEquivalentMathAnswer('2a + 2b', '2(a+b)')).toBe(true)
    expect(isEquivalentMathAnswer('a(b+c)', 'ab+ac')).toBe(true)
    expect(isEquivalentMathAnswer('V = abc', 'abc')).toBe(true)
    expect(isEquivalentMathAnswer('\\frac{4}{3}πr^3', '(4/3)pi*r^3')).toBe(true)
  })

  it('normalizes decimal commas only inside numeric values', () => {
    expect(isEquivalentMathAnswer('3,14', '3.14')).toBe(true)
    expect(isEquivalentMathAnswer('3,15', '3.14')).toBe(false)
  })

  it('requires compatible units for numeric answers', () => {
    expect(isEquivalentMathAnswer('12 cm²', '12cm^2')).toBe(true)
    expect(isEquivalentMathAnswer('12 cm', '12cm²')).toBe(false)
    expect(isEquivalentMathAnswer('12', '12 cm²')).toBe(false)
  })

  it('always rejects an empty response', () => {
    expect(isEquivalentMathAnswer('', '')).toBe(false)
    expect(isEquivalentMathAnswer('   ', '0')).toBe(false)
  })

  it('produces stable canonical strings', () => {
    expect(normalizeMathAnswer(' 6 × a^{2}. ')).toBe('6a^2')
    expect(normalizeMathAnswer('2 * (a + b) * h')).toBe('2(a+b)h')
  })
})

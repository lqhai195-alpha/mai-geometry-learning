const SUPERSCRIPTS: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
}

const COEFFICIENT_EPSILON = 1e-9

type Polynomial = Map<string, number>
type Token =
  | { kind: 'number'; value: number }
  | { kind: 'identifier'; value: string }
  | { kind: 'operator'; value: '+' | '-' | '*' | '/' | '^' }
  | { kind: 'left-parenthesis' }
  | { kind: 'right-parenthesis' }

export type MathAnswerComparisonOptions = {
  tolerance?: number
  expectedUnit?: string
  requireUnit?: boolean
}

function replaceSimpleLatexFractions(value: string): string {
  let next = value
  let previous = ''
  while (next !== previous) {
    previous = next
    next = next.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '(($1)/($2))')
  }
  return next
}

function normalizeExpressionSource(value: string): string {
  return replaceSimpleLatexFractions(value)
    .trim()
    .toLocaleLowerCase('vi')
    .replace(/[;:!?]+$/g, '')
    .replace(/\.$/g, '')
    .replace(/\$/g, '')
    .replace(/\\left|\\right/g, '')
    .replace(/\\,/g, '')
    .replace(/\\pi|π/g, 'pi')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/[×·]/g, '*')
    .replace(/[−–—]/g, '-')
    .replace(/\^\{([^{}]+)\}/g, '^($1)')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (chars) =>
      `^${[...chars].map((char) => SUPERSCRIPTS[char] ?? char).join('')}`,
    )
    .replace(/\{/g, '(')
    .replace(/\}/g, ')')
    .replace(/\s+/g, '')
}

/**
 * Produces a stable display-oriented canonical value. Equivalence checks use
 * the parser below instead of comparing this string, because removing a
 * multiplication sign must never turn `2*3` into the number `23`.
 */
export function normalizeMathAnswer(value: string): string {
  return normalizeExpressionSource(value)
    .replace(/\^\((\d+)\)/g, '^$1')
    .replace(/([a-z])\^1(?!\d)/g, '$1')
    .replace(/\*/g, '')
}

function tokenize(value: string): Token[] | null {
  const tokens: Token[] = []

  for (let index = 0; index < value.length;) {
    const char = value[index]!

    if (/\d|[.,]/.test(char)) {
      let cursor = index
      let separatorCount = 0
      while (cursor < value.length && /\d|[.,]/.test(value[cursor]!)) {
        if (value[cursor] === '.' || value[cursor] === ',') separatorCount += 1
        cursor += 1
      }
      const raw = value.slice(index, cursor)
      if (separatorCount > 1 || !/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(raw)) return null
      const parsed = Number(raw.replace(',', '.'))
      if (!Number.isFinite(parsed)) return null
      tokens.push({ kind: 'number', value: parsed })
      index = cursor
      continue
    }

    if (/[a-z]/.test(char)) {
      if (value.slice(index, index + 2) === 'pi') {
        tokens.push({ kind: 'identifier', value: 'pi' })
        index += 2
      } else {
        // Geometry formulas conventionally use single-letter variables. Split
        // `abc` into `a*b*c` while preserving `pi` as one identifier.
        tokens.push({ kind: 'identifier', value: char })
        index += 1
      }
      continue
    }

    if (char === '+' || char === '-' || char === '*' || char === '/' || char === '^') {
      tokens.push({ kind: 'operator', value: char })
      index += 1
      continue
    }
    if (char === '(') {
      tokens.push({ kind: 'left-parenthesis' })
      index += 1
      continue
    }
    if (char === ')') {
      tokens.push({ kind: 'right-parenthesis' })
      index += 1
      continue
    }
    return null
  }

  const withImplicitMultiplication: Token[] = []
  for (const token of tokens) {
    const previous = withImplicitMultiplication.at(-1)
    const previousEndsFactor = previous?.kind === 'number'
      || previous?.kind === 'identifier'
      || previous?.kind === 'right-parenthesis'
    const currentStartsFactor = token.kind === 'number'
      || token.kind === 'identifier'
      || token.kind === 'left-parenthesis'
    if (previousEndsFactor && currentStartsFactor) {
      withImplicitMultiplication.push({ kind: 'operator', value: '*' })
    }
    withImplicitMultiplication.push(token)
  }
  return withImplicitMultiplication
}

function polynomial(entries: Array<[string, number]>): Polynomial {
  const result = new Map<string, number>()
  for (const [key, value] of entries) {
    if (Math.abs(value) > COEFFICIENT_EPSILON) result.set(key, value)
  }
  return result
}

function constant(value: number): Polynomial {
  return polynomial([['', value]])
}

function variable(name: string): Polynomial {
  return polynomial([[`${name}^1`, 1]])
}

function monomialPowers(key: string): Map<string, number> {
  if (!key) return new Map()
  return new Map(key.split('*').map((part) => {
    const [name, exponent = '1'] = part.split('^')
    return [name!, Number(exponent)] as const
  }))
}

function monomialKey(powers: Map<string, number>): string {
  return [...powers.entries()]
    .filter(([, exponent]) => exponent !== 0)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, exponent]) => `${name}^${exponent}`)
    .join('*')
}

function addPolynomials(left: Polynomial, right: Polynomial, rightScale = 1): Polynomial {
  const result = new Map(left)
  for (const [key, value] of right) {
    const next = (result.get(key) ?? 0) + value * rightScale
    if (Math.abs(next) <= COEFFICIENT_EPSILON) result.delete(key)
    else result.set(key, next)
  }
  return result
}

function scalePolynomial(value: Polynomial, scale: number): Polynomial {
  return polynomial([...value.entries()].map(([key, coefficient]) => [key, coefficient * scale]))
}

function multiplyMonomials(left: string, right: string): string {
  const powers = monomialPowers(left)
  for (const [name, exponent] of monomialPowers(right)) {
    powers.set(name, (powers.get(name) ?? 0) + exponent)
  }
  return monomialKey(powers)
}

function multiplyPolynomials(left: Polynomial, right: Polynomial): Polynomial {
  let result: Polynomial = new Map()
  for (const [leftKey, leftValue] of left) {
    for (const [rightKey, rightValue] of right) {
      result = addPolynomials(result, polynomial([
        [multiplyMonomials(leftKey, rightKey), leftValue * rightValue],
      ]))
    }
  }
  return result
}

function constantValue(value: Polynomial): number | null {
  if (value.size === 0) return 0
  if (value.size === 1 && value.has('')) return value.get('') ?? 0
  return null
}

function powerPolynomial(base: Polynomial, exponent: number): Polynomial | null {
  if (!Number.isInteger(exponent) || exponent < 0 || exponent > 12) return null
  let result = constant(1)
  for (let count = 0; count < exponent; count += 1) {
    result = multiplyPolynomials(result, base)
  }
  return result
}

function parsePolynomialExpression(value: string): Polynomial | null {
  const parsedTokens = tokenize(value)
  if (!parsedTokens || parsedTokens.length === 0) return null
  const tokens: Token[] = parsedTokens
  let index = 0

  function current(): Token | undefined {
    return tokens[index]
  }

  function consumeOperator(operator: '+' | '-' | '*' | '/' | '^'): boolean {
    const token = current()
    if (token?.kind !== 'operator' || token.value !== operator) return false
    index += 1
    return true
  }

  function parsePrimary(): Polynomial | null {
    const token = current()
    if (!token) return null
    if (token.kind === 'number') {
      index += 1
      return constant(token.value)
    }
    if (token.kind === 'identifier') {
      index += 1
      return variable(token.value)
    }
    if (token.kind === 'left-parenthesis') {
      index += 1
      const nested = parseExpression()
      if (!nested || current()?.kind !== 'right-parenthesis') return null
      index += 1
      return nested
    }
    return null
  }

  function parsePower(): Polynomial | null {
    const base = parsePrimary()
    if (!base) return null
    if (!consumeOperator('^')) return base
    const exponentPolynomial = parseUnary()
    if (!exponentPolynomial) return null
    const exponent = constantValue(exponentPolynomial)
    return exponent === null ? null : powerPolynomial(base, exponent)
  }

  function parseUnary(): Polynomial | null {
    if (consumeOperator('+')) return parseUnary()
    if (consumeOperator('-')) {
      const value = parseUnary()
      return value ? scalePolynomial(value, -1) : null
    }
    return parsePower()
  }

  function parseTerm(): Polynomial | null {
    let result = parseUnary()
    if (!result) return null
    while (true) {
      if (consumeOperator('*')) {
        const right = parseUnary()
        if (!right) return null
        result = multiplyPolynomials(result, right)
        continue
      }
      if (consumeOperator('/')) {
        const right = parseUnary()
        if (!right) return null
        const divisor = constantValue(right)
        if (divisor === null || Math.abs(divisor) <= COEFFICIENT_EPSILON) return null
        result = scalePolynomial(result, 1 / divisor)
        continue
      }
      return result
    }
  }

  function parseExpression(): Polynomial | null {
    let result = parseTerm()
    if (!result) return null
    while (true) {
      if (consumeOperator('+')) {
        const right = parseTerm()
        if (!right) return null
        result = addPolynomials(result, right)
        continue
      }
      if (consumeOperator('-')) {
        const right = parseTerm()
        if (!right) return null
        result = addPolynomials(result, right, -1)
        continue
      }
      return result
    }
  }

  const result = parseExpression()
  return result && index === tokens.length ? result : null
}

function expressionCandidates(value: string): string[] {
  const normalized = normalizeExpressionSource(value)
  const candidates = [normalized]
  const parts = normalized.split('=')
  if (parts.length === 2 && parts[1]) candidates.push(parts[1])
  return [...new Set(candidates)]
}

function parseEquationOrExpression(value: string): Polynomial | null {
  const parts = value.split('=')
  if (parts.length === 1) return parsePolynomialExpression(value)
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null
  const left = parsePolynomialExpression(parts[0])
  const right = parsePolynomialExpression(parts[1])
  return left && right ? addPolynomials(left, right, -1) : null
}

function polynomialsEqual(left: Polynomial, right: Polynomial, tolerance: number): boolean {
  const keys = new Set([...left.keys(), ...right.keys()])
  for (const key of keys) {
    const leftValue = left.get(key) ?? 0
    const rightValue = right.get(key) ?? 0
    const scale = Math.max(1, Math.abs(leftValue), Math.abs(rightValue))
    if (Math.abs(leftValue - rightValue) > tolerance * scale) return false
  }
  return true
}

function normalizeUnit(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('vi')
    .replace(/\s+/g, '')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\^\{([23])\}/g, '^$1')
    .replace(/(?:lít|litre|liter)$/u, 'l')
}

function isKnownUnit(value: string): boolean {
  return value === ''
    || /^(?:mm|cm|dm|m|dam|hm|km)(?:\^?[23])?$/.test(value)
    || /^(?:ml|cl|dl|l)$/.test(value)
}

function parseNumericAnswer(value: string): { value: number; unit: string } | null {
  const normalized = value
    .trim()
    .toLocaleLowerCase('vi')
    .replace(/\$/g, '')
    .replace(/[;:!?]+$/g, '')
    .replace(/\.$/g, '')
  const match = normalized.match(/^([+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+))\s*(.*?)\s*$/u)
  if (!match) return null
  const parsed = Number(match[1]!.replace(',', '.'))
  const unit = normalizeUnit(match[2] ?? '')
  if (!Number.isFinite(parsed) || !isKnownUnit(unit)) return null
  return { value: parsed, unit }
}

function normalizeLiteral(value: string): string {
  return normalizeExpressionSource(value).replace(/\^\((\d+)\)/g, '^$1')
}

export function isEquivalentMathAnswer(
  studentAnswer: string,
  expectedAnswer: string,
  options: MathAnswerComparisonOptions = {},
): boolean {
  if (!studentAnswer.trim() || !expectedAnswer.trim()) return false
  const tolerance = options.tolerance ?? COEFFICIENT_EPSILON
  const studentNumeric = parseNumericAnswer(studentAnswer)
  const expectedNumeric = parseNumericAnswer(expectedAnswer)

  if (studentNumeric && expectedNumeric) {
    const expectedUnit = normalizeUnit(options.expectedUnit ?? expectedNumeric.unit)
    if ((options.requireUnit || expectedUnit) && studentNumeric.unit !== expectedUnit) return false
    if (!options.requireUnit && !expectedUnit && studentNumeric.unit) return false
    const scale = Math.max(1, Math.abs(studentNumeric.value), Math.abs(expectedNumeric.value))
    return Math.abs(studentNumeric.value - expectedNumeric.value) <= tolerance * scale
  }

  for (const studentCandidate of expressionCandidates(studentAnswer)) {
    const studentPolynomial = parseEquationOrExpression(studentCandidate)
    if (!studentPolynomial) continue
    for (const expectedCandidate of expressionCandidates(expectedAnswer)) {
      const expectedPolynomial = parseEquationOrExpression(expectedCandidate)
      if (expectedPolynomial && polynomialsEqual(studentPolynomial, expectedPolynomial, tolerance)) return true
    }
  }

  // Unsupported prose answers remain exact after conservative whitespace and
  // notation normalization. Punctuation inside a value is never discarded.
  return normalizeLiteral(studentAnswer) === normalizeLiteral(expectedAnswer)
}

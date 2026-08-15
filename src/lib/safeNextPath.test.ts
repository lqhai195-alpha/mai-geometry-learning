import { describe, expect, it } from 'vitest'
import { safeNextPath } from './safeNextPath'

describe('safeNextPath', () => {
  it('accepts approved internal learning routes with query strings', () => {
    expect(safeNextPath('/learn/cube?step=observe')).toBe('/learn/cube?step=observe')
    expect(safeNextPath('/dashboard')).toBe('/dashboard')
    expect(safeNextPath('/management')).toBe('/management')
  })

  it('rejects external, protocol-relative and privileged routes', () => {
    expect(safeNextPath('https://example.com/learn/cube')).toBeNull()
    expect(safeNextPath('//example.com/learn/cube')).toBeNull()
    expect(safeNextPath('/learning-admin')).toBeNull()
    expect(safeNextPath('/api/dashboard')).toBeNull()
  })
})

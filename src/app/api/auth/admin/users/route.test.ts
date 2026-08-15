import { describe, expect, it } from 'vitest'
import * as usersRoute from './route'

describe('learning admin user route policy', () => {
  it('does not expose a direct account creation endpoint', () => {
    expect('POST' in usersRoute).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { areLegacyToolsEnabled } from './legacyTools'

describe('legacy route policy', () => {
  it('keeps legacy tools available for local development', () => {
    expect(areLegacyToolsEnabled({ NODE_ENV: 'development' })).toBe(true)
  })

  it('disables legacy tools in production unless explicitly restored', () => {
    expect(areLegacyToolsEnabled({ NODE_ENV: 'production' })).toBe(false)
    expect(areLegacyToolsEnabled({ NODE_ENV: 'production', ENABLE_LEGACY_TOOLS: 'true' })).toBe(true)
  })
})

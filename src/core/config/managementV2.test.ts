import { afterEach, describe, expect, it } from 'vitest'
import { managementV2Flags } from './managementV2'

const original = {
  write: process.env.MANAGEMENT_V2_WRITE,
  read: process.env.MANAGEMENT_V2_READ,
  ui: process.env.MANAGEMENT_V2_UI,
}

afterEach(() => {
  for (const [name, value] of Object.entries({
    MANAGEMENT_V2_WRITE: original.write,
    MANAGEMENT_V2_READ: original.read,
    MANAGEMENT_V2_UI: original.ui,
  })) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

describe('Management V2 feature flags', () => {
  it('keeps all phases disabled unless explicitly enabled', () => {
    delete process.env.MANAGEMENT_V2_WRITE
    delete process.env.MANAGEMENT_V2_READ
    delete process.env.MANAGEMENT_V2_UI
    expect(managementV2Flags()).toEqual({ write: false, read: false, ui: false })
  })

  it('enables phases independently', () => {
    process.env.MANAGEMENT_V2_WRITE = 'true'
    process.env.MANAGEMENT_V2_READ = 'false'
    process.env.MANAGEMENT_V2_UI = 'TRUE'
    expect(managementV2Flags()).toEqual({ write: true, read: false, ui: true })
  })
})

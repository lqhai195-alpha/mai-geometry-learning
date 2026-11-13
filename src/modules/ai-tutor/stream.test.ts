import { describe, expect, it } from 'vitest'
import { createSseParser, encodeTutorEvent, visibleDeepSeekDelta } from './stream'

describe('tutor SSE', () => {
  it('reassembles events split across lines and CRLF boundaries', () => {
    const events: Array<[string, string]> = []
    const parser = createSseParser((event, data) => events.push([event, data]))
    const input = 'event: delta\r\ndata: "Xin "\r\n\r\nevent: delta\r\ndata: "chào"\r\n\r\n'
    for (const character of input) parser.push(character)
    parser.finish()
    expect(events).toEqual([['delta', '"Xin "'], ['delta', '"chào"']])
  })

  it('encodes text as a single safe event', () => {
    const events: Array<[string, string]> = []
    const parser = createSseParser((event, data) => events.push([event, data]))
    parser.push(encodeTutorEvent('delta', 'a\n\nb'))
    expect(events).toEqual([['delta', '"a\\n\\nb"']])
  })

  it('keeps only visible content and never forwards reasoning', () => {
    expect(visibleDeepSeekDelta(JSON.stringify({ choices: [{ delta: { reasoning_content: 'private thought' } }] }))).toBe('')
    expect(visibleDeepSeekDelta(JSON.stringify({ choices: [{ delta: { content: 'Hướng dẫn', reasoning_content: 'private thought' } }] }))).toBe('Hướng dẫn')
  })
})

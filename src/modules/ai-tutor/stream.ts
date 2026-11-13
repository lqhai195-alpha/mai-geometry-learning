export type TutorEvent = 'status' | 'delta' | 'done' | 'error'

export function encodeTutorEvent(event: TutorEvent, data: string): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
}

export function visibleDeepSeekDelta(data: string): string {
  try {
    const payload = JSON.parse(data) as { choices?: Array<{ delta?: { content?: unknown; reasoning_content?: unknown } }> }
    return typeof payload.choices?.[0]?.delta?.content === 'string'
      ? payload.choices[0].delta.content
      : ''
  } catch {
    return ''
  }
}

export function createSseParser(onEvent: (event: string, data: string) => void) {
  let buffer = ''
  let event = 'message'
  let data: string[] = []

  function dispatch() {
    if (data.length) onEvent(event, data.join('\n'))
    event = 'message'
    data = []
  }

  return {
    push(chunk: string) {
      buffer += chunk.replaceAll('\r\n', '\n')
      let end = buffer.indexOf('\n')
      while (end !== -1) {
        const line = buffer.slice(0, end).replace(/\r$/, '')
        buffer = buffer.slice(end + 1)
        if (!line) dispatch()
        else if (line.startsWith('event:')) event = line.slice(6).trim()
        else if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
        end = buffer.indexOf('\n')
      }
    },
    finish() {
      if (buffer) this.push('\n')
      dispatch()
    },
  }
}

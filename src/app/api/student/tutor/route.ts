import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { runtimeEnvValue } from '@/core/config/runtimeEnv'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { getCoreLesson } from '@/modules/curriculum/application/getLesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import { TUTOR_SYSTEM_PROMPT, tutorLessonContext } from '@/modules/ai-tutor/context'
import { createSseParser, encodeTutorEvent, visibleDeepSeekDelta } from '@/modules/ai-tutor/stream'

export const runtime = 'nodejs'

const requestSchema = z.object({
  lessonKey: z.string().max(48),
  sectionId: z.string().max(48),
  question: z.string().trim().min(2).max(1000),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().trim().min(1).max(2000),
  })).max(6).default([]),
})

function errorResponse(error: string, status: number, retryAfterSeconds?: number) {
  return NextResponse.json({ error }, {
    status,
    headers: retryAfterSeconds ? { 'Retry-After': String(retryAfterSeconds) } : undefined,
  })
}

export async function POST(request: Request) {
  if (runtimeEnvValue('AI_TUTOR_ENABLED') !== 'true') return errorResponse('Gia sư AI chưa được bật.', 503)
  if (!isDbConfigured()) return errorResponse('Dịch vụ học tập chưa sẵn sàng.', 503)
  const auth = await requireLearningRole('admin')
  if (!auth.ok) return errorResponse('Gia sư AI đang chỉ mở cho quản trị viên dùng thử.', auth.status)
  const key = runtimeEnvValue('DEEPSEEK_API_KEY')
  if (!key) return errorResponse('Gia sư AI chưa được cấu hình.', 503)
  if (Number(request.headers.get('content-length') ?? 0) > 12000) return errorResponse('Câu hỏi quá dài.', 413)
  const input = requestSchema.safeParse(await request.json().catch(() => null))
  if (!input.success) return errorResponse('Câu hỏi không hợp lệ.', 400)
  const lesson = getCoreLesson(legacyCurriculumAdapter, input.data.lessonKey)
  if (!lesson) return errorResponse('Không tìm thấy bài học.', 404)

  try {
    for (const [suffix, limit, windowMs] of [
      ['minute', 6, 60_000], ['day', 50, 86_400_000], ['global-day', 2000, 86_400_000],
    ] as const) {
      const rate = await consumeRateLimit({
        key: suffix === 'global-day' ? 'ai-tutor:global-day' : `ai-tutor:${auth.session.id}:${suffix}`,
        limit,
        windowMs,
      })
      if (!rate.allowed) return errorResponse('Em đã hỏi hơi nhiều. Hãy thử lại sau nhé.', 429, rate.retryAfterSeconds)
    }
  } catch {
    return errorResponse('Gia sư AI tạm thời chưa sẵn sàng.', 503)
  }

  const context = tutorLessonContext(lesson, input.data.sectionId)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 45_000)
  request.signal.addEventListener('abort', () => controller.abort(), { once: true })
  let upstream: Response
  try {
    upstream = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: runtimeEnvValue('DEEPSEEK_MODEL') ?? 'deepseek-chat',
        stream: true,
        max_tokens: 800,
        temperature: 0.4,
        messages: [
          { role: 'system', content: TUTOR_SYSTEM_PROMPT },
          { role: 'system', content: context.text },
          ...input.data.history,
          { role: 'user', content: input.data.question },
        ],
      }),
      signal: controller.signal,
    })
  } catch {
    clearTimeout(timeout)
    return errorResponse('Chưa kết nối được với gia sư AI. Em thử lại sau nhé.', 502)
  }
  if (!upstream.ok || !upstream.body) {
    clearTimeout(timeout)
    await upstream.body?.cancel().catch(() => undefined)
    return errorResponse('Gia sư AI tạm thời chưa trả lời được. Em thử lại sau nhé.', 502)
  }

  const encoder = new TextEncoder()
  let cancelled = false
  const stream = new ReadableStream<Uint8Array>({
    async start(destination) {
      const reader = upstream.body!.getReader()
      const decoder = new TextDecoder()
      let finished = false
      let answerLength = 0
      const parser = createSseParser((_event, data) => {
        if (data === '[DONE]') { finished = true; return }
        const delta = visibleDeepSeekDelta(data)
        if (delta && answerLength < 12000 && !cancelled) {
          const safeDelta = delta.slice(0, 12000 - answerLength)
          answerLength += safeDelta.length
          destination.enqueue(encoder.encode(encodeTutorEvent('delta', safeDelta)))
        }
      })
      try {
        destination.enqueue(encoder.encode(encodeTutorEvent('status', 'Đang suy nghĩ về câu hỏi...')))
        while (!finished) {
          const { done, value } = await reader.read()
          if (done) break
          parser.push(decoder.decode(value, { stream: true }))
        }
        parser.push(decoder.decode())
        parser.finish()
        if (!cancelled) destination.enqueue(encoder.encode(encodeTutorEvent(answerLength ? 'done' : 'error', answerLength ? '' : 'Gia sư AI chưa tạo được câu trả lời.')))
      } catch {
        if (!cancelled && !request.signal.aborted) destination.enqueue(encoder.encode(encodeTutorEvent('error', 'Kết nối bị gián đoạn. Em thử lại nhé.')))
      } finally {
        clearTimeout(timeout)
        await reader.cancel().catch(() => undefined)
        if (!cancelled) destination.close()
      }
    },
    cancel() { cancelled = true; controller.abort(); clearTimeout(timeout) },
  })
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}

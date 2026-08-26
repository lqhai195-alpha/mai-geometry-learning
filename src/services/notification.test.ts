import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendParentNotification, type NotificationData } from './notification'

const base: NotificationData = {
  studentName: 'Nguyễn Minh Anh',
  studentEmail: 'student@example.invalid',
  score: 8,
  total: 10,
  scorePercent: 80,
  weakTopics: ['formulas'],
  shapeKey: 'cube',
  parentEmail: null,
  phoneNumber: null,
}

describe('parent notification delivery', () => {
  afterEach(() => vi.restoreAllMocks())

  it('reports missing contact and unsupported SMS as not configured, never sent', async () => {
    await expect(sendParentNotification(base, { apiKey: null })).resolves.toMatchObject({
      status: 'not_configured',
      provider: 'none',
      errorCode: 'parent_contact_missing',
    })
    await expect(sendParentNotification({ ...base, phoneNumber: '0901234567' }, { apiKey: null })).resolves.toMatchObject({
      status: 'not_configured',
      provider: 'sms',
      errorCode: 'sms_provider_not_configured',
    })
  })

  it('reports an unconfigured email provider without logging contact data', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const result = await sendParentNotification({ ...base, parentEmail: 'parent@example.com' }, { apiKey: null })
    expect(result).toMatchObject({
      status: 'not_configured',
      provider: 'resend',
      errorCode: 'email_provider_not_configured',
    })
    expect(JSON.stringify(log.mock.calls)).not.toContain('parent@example.com')
  })

  it('marks sent only after the provider confirms a message id', async () => {
    const sendEmail = vi.fn().mockResolvedValue({ id: 'provider-message-1' })
    const result = await sendParentNotification(
      { ...base, parentEmail: 'parent@example.com' },
      { apiKey: null, sendEmail },
    )
    expect(result).toEqual({
      status: 'sent',
      channel: 'email',
      provider: 'resend',
      messageId: 'provider-message-1',
    })
    expect(sendEmail).toHaveBeenCalledTimes(1)
  })

  it('redacts provider exceptions and PII from failure logs', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const result = await sendParentNotification(
      { ...base, parentEmail: 'parent-secret@example.com' },
      {
        apiKey: null,
        sendEmail: async () => { throw new Error('parent-secret@example.com provider payload') },
      },
    )
    expect(result).toMatchObject({ status: 'failed', errorCode: 'email_delivery_failed' })
    const logged = JSON.stringify(log.mock.calls)
    expect(logged).not.toContain('parent-secret@example.com')
    expect(logged).not.toContain('Nguyễn Minh Anh')
  })
})

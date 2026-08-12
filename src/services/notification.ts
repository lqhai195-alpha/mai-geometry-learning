/**
 * Parent Notification Service
 * Sends email notifications to parents about student exercise results via Resend
 */

import { Resend } from 'resend'

type NotificationData = {
  studentName: string
  studentEmail: string
  score: number
  total: number
  scorePercent: number
  weakTopics: string[]
  shapeKey: string
  parentEmail?: string | null
  phoneNumber?: string | null
}

const TOPIC_LABELS: Record<string, string> = {
  recognition: 'Nhận biết',
  objects: 'Đối tượng',
  formulas: 'Công thức',
  matching: 'Ghép cặp',
}

/**
 * Generate HTML email template for parent notification
 */
function generateEmailHTML(data: NotificationData): string {
  const weakTopicsText = data.weakTopics.length > 0
    ? data.weakTopics.map((topic) => TOPIC_LABELS[topic] || topic).join(', ')
    : 'Không có'

  const statusColor = data.scorePercent >= 80 ? '#10b981' : data.scorePercent >= 60 ? '#f59e0b' : '#ef4444'
  const statusText = data.scorePercent >= 80 ? 'Xuất sắc!' : data.scorePercent >= 60 ? 'Khá tốt' : 'Cần cải thiện'

  return `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Thông báo kết quả học tập</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f3f4f6;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: bold;">
                📚 Thông báo kết quả học tập
              </h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 30px;">
              <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px;">
                Kính gửi Quý Phụ huynh,
              </p>

              <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px;">
                Con của Quý Phụ huynh (<strong>${data.studentName}</strong>) vừa hoàn thành bài tập về <strong>${data.shapeKey}</strong>.
              </p>

              <!-- Result Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; border: 2px solid #e5e7eb; border-radius: 8px; margin: 20px 0;">
                <tr>
                  <td style="padding: 20px;">
                    <h2 style="margin: 0 0 15px 0; color: #111827; font-size: 18px;">Kết quả:</h2>

                    <div style="margin-bottom: 15px;">
                      <p style="margin: 0 0 5px 0; color: #6b7280; font-size: 14px;">Điểm số:</p>
                      <p style="margin: 0; color: #111827; font-size: 24px; font-weight: bold;">
                        ${data.score}/${data.total} câu đúng (${data.scorePercent}%)
                      </p>
                    </div>

                    <div style="margin-bottom: 15px;">
                      <p style="margin: 0 0 5px 0; color: #6b7280; font-size: 14px;">Đánh giá:</p>
                      <p style="margin: 0; color: ${statusColor}; font-size: 18px; font-weight: bold;">
                        ${statusText}
                      </p>
                    </div>

                    ${data.weakTopics.length > 0 ? `
                    <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; border-radius: 4px; margin-top: 15px;">
                      <p style="margin: 0 0 5px 0; color: #92400e; font-size: 14px; font-weight: bold;">
                        ⚠️ Kiến thức cần củng cố:
                      </p>
                      <p style="margin: 0; color: #92400e; font-size: 14px;">
                        ${weakTopicsText}
                      </p>
                    </div>
                    ` : `
                    <div style="background-color: #d1fae5; border-left: 4px solid #10b981; padding: 12px; border-radius: 4px; margin-top: 15px;">
                      <p style="margin: 0; color: #065f46; font-size: 14px; font-weight: bold;">
                        ✓ Con đã nắm vững kiến thức!
                      </p>
                    </div>
                    `}
                  </td>
                </tr>
              </table>

              ${data.weakTopics.length > 0 ? `
              <p style="margin: 20px 0; color: #374151; font-size: 16px;">
                Hệ thống đã tạo các bài tập rèn luyện để giúp con củng cố các phần kiến thức còn yếu.
                Vui lòng khuyến khích con tiếp tục luyện tập.
              </p>
              ` : ''}

              <p style="margin: 20px 0 0 0; color: #374151; font-size: 16px;">
                Trân trọng,<br>
                <strong>Hệ thống học tập Hình học</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0; color: #6b7280; font-size: 12px;">
                Email này được gửi tự động. Vui lòng không trả lời email này.
              </p>
              <p style="margin: 10px 0 0 0; color: #6b7280; font-size: 12px;">
                © 2024 Hệ thống học tập Hình học
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()
}

/**
 * Generate plain-text email body for parent notification
 */
function generateEmailText(data: NotificationData): string {
  return `
Kính gửi Quý Phụ huynh,

Con của Quý Phụ huynh (${data.studentName}) vừa hoàn thành bài tập về ${data.shapeKey}.

Kết quả: ${data.score}/${data.total} câu đúng (${data.scorePercent}%)
${data.weakTopics.length > 0
    ? `Kiến thức cần củng cố: ${data.weakTopics.map((topic) => TOPIC_LABELS[topic] || topic).join(', ')}`
    : 'Con đã nắm vững kiến thức!'}

Trân trọng,
Hệ thống học tập Hình học
  `.trim()
}

/**
 * Send email notification to parent via Resend.
 * Gracefully skips (with a warning) when RESEND_API_KEY is not configured.
 */
export async function sendParentNotification(data: NotificationData): Promise<{ success: boolean; error?: string }> {
  // Skip if no parent contact info
  if (!data.parentEmail && !data.phoneNumber) {
    return { success: false, error: 'No parent contact info' }
  }

  // ── Email notification via Resend (priority) ──────────────────────────────
  if (data.parentEmail) {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) {
      console.warn('[Notification] RESEND_API_KEY is not set — skipping email notification.')
      return { success: false, error: 'RESEND_API_KEY not configured' }
    }

    try {
      const resend = new Resend(apiKey)
      const fromEmail = process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev'

      const { data: result, error } = await resend.emails.send({
        from: fromEmail,
        to: [data.parentEmail],
        subject: `Thông báo kết quả học tập - ${data.studentName}`,
        html: generateEmailHTML(data),
        text: generateEmailText(data),
      })

      if (error) {
        console.error('[Notification] Resend error:', error)
        return { success: false, error: error.message }
      }

      console.log('[Notification] Email sent via Resend, id:', result?.id)
      return { success: true }
    } catch (error) {
      console.error('[Notification] Email error:', error)
      return { success: false, error: 'Failed to send email' }
    }
  }

  // ── SMS notification (fallback — not yet integrated) ─────────────────────
  if (data.phoneNumber) {
    try {
      const smsText = `[Học tập] ${data.studentName} vừa hoàn thành bài tập ${data.shapeKey}. Điểm: ${data.score}/${data.total} (${data.scorePercent}%). ${data.weakTopics.length > 0 ? `Cần luyện thêm: ${data.weakTopics.map((topic) => TOPIC_LABELS[topic] || topic).join(', ')}` : 'Xuất sắc!'}`

      // TODO: Integrate with SMS service (Twilio, AWS SNS)
      console.log('[Notification] SMS would be sent to:', data.phoneNumber)
      console.log('[Notification] SMS text:', smsText)

      return { success: true }
    } catch (error) {
      console.error('[Notification] SMS error:', error)
      return { success: false, error: 'Failed to send SMS' }
    }
  }

  return { success: false, error: 'No notification method available' }
}

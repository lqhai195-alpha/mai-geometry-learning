/**
 * Test script: gửi email thông báo kết quả học tập qua Resend
 * Chạy: tsx --env-file=.env.local scripts/test-resend.ts
 */
import { Resend } from 'resend'

const TOPIC_LABELS: Record<string, string> = {
  recognition: 'Nhận biết',
  objects: 'Đối tượng',
  formulas: 'Công thức',
  matching: 'Ghép cặp',
}

function generateEmailHTML(data: {
  studentName: string
  score: number
  total: number
  scorePercent: number
  weakTopics: string[]
  shapeKey: string
}): string {
  const weakTopicsText = data.weakTopics.length > 0
    ? data.weakTopics.map((t) => TOPIC_LABELS[t] || t).join(', ')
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
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <!-- Header -->
        <tr>
          <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
            <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: bold;">📚 Thông báo kết quả học tập</h1>
            <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.8); font-size: 13px;">🧪 ĐÂY LÀ EMAIL TEST</p>
          </td>
        </tr>
        <!-- Content -->
        <tr>
          <td style="padding: 30px;">
            <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px;">Kính gửi Quý Phụ huynh,</p>
            <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px;">
              Con của Quý Phụ huynh (<strong>${data.studentName}</strong>) vừa hoàn thành bài tập về <strong>${data.shapeKey}</strong>.
            </p>
            <!-- Result Box -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; border: 2px solid #e5e7eb; border-radius: 8px; margin: 20px 0;">
              <tr><td style="padding: 20px;">
                <h2 style="margin: 0 0 15px 0; color: #111827; font-size: 18px;">Kết quả:</h2>
                <div style="margin-bottom: 15px;">
                  <p style="margin: 0 0 5px 0; color: #6b7280; font-size: 14px;">Điểm số:</p>
                  <p style="margin: 0; color: #111827; font-size: 24px; font-weight: bold;">${data.score}/${data.total} câu đúng (${data.scorePercent}%)</p>
                </div>
                <div style="margin-bottom: 15px;">
                  <p style="margin: 0 0 5px 0; color: #6b7280; font-size: 14px;">Đánh giá:</p>
                  <p style="margin: 0; color: ${statusColor}; font-size: 18px; font-weight: bold;">${statusText}</p>
                </div>
                ${data.weakTopics.length > 0 ? `
                <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; border-radius: 4px; margin-top: 15px;">
                  <p style="margin: 0 0 5px 0; color: #92400e; font-size: 14px; font-weight: bold;">⚠️ Kiến thức cần củng cố:</p>
                  <p style="margin: 0; color: #92400e; font-size: 14px;">${weakTopicsText}</p>
                </div>` : `
                <div style="background-color: #d1fae5; border-left: 4px solid #10b981; padding: 12px; border-radius: 4px; margin-top: 15px;">
                  <p style="margin: 0; color: #065f46; font-size: 14px; font-weight: bold;">✓ Con đã nắm vững kiến thức!</p>
                </div>`}
              </td></tr>
            </table>
            <p style="margin: 20px 0 0 0; color: #374151; font-size: 16px;">Trân trọng,<br><strong>Hệ thống học tập Hình học</strong></p>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="margin: 0; color: #6b7280; font-size: 12px;">Email này được gửi tự động từ script test. Vui lòng không trả lời.</p>
            <p style="margin: 10px 0 0 0; color: #6b7280; font-size: 12px;">© 2024 Hệ thống học tập Hình học</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`.trim()
}

async function main() {
  const apiKey = process.env.RESEND_API_KEY
  const fromEmail = process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev'
  const toEmail = 'truongminhxuantung6@gmail.com' // Resend sandbox: chỉ gửi được tới email chủ tài khoản

  if (!apiKey) {
    console.error('❌ RESEND_API_KEY chưa được set trong .env.local')
    process.exit(1)
  }

  // Dữ liệu test giả lập: học sinh đã làm bài với điểm 7/10
  const testData = {
    studentName: 'Nguyễn Văn An',
    score: 7,
    total: 10,
    scorePercent: 70,
    weakTopics: ['formulas', 'matching'],
    shapeKey: 'Tam giác đều',
  }

  console.log('📧 Đang gửi email test tới:', toEmail)
  console.log('   From:', fromEmail)
  console.log('   RESEND_API_KEY:', apiKey.slice(0, 8) + '...')
  console.log('   Dữ liệu test:', JSON.stringify(testData, null, 2))
  console.log('')

  const resend = new Resend(apiKey)

  const { data, error } = await resend.emails.send({
    from: fromEmail,
    to: [toEmail],
    subject: `[TEST] Thông báo kết quả học tập - ${testData.studentName}`,
    html: generateEmailHTML(testData),
    text: `
[TEST EMAIL]
Kính gửi Quý Phụ huynh,

Con của Quý Phụ huynh (${testData.studentName}) vừa hoàn thành bài tập về ${testData.shapeKey}.

Kết quả: ${testData.score}/${testData.total} câu đúng (${testData.scorePercent}%)
Kiến thức cần củng cố: ${testData.weakTopics.map((t) => TOPIC_LABELS[t] || t).join(', ')}

Trân trọng,
Hệ thống học tập Hình học
    `.trim(),
  })

  if (error) {
    console.error('❌ Gửi email thất bại!')
    console.error('   Lỗi:', JSON.stringify(error, null, 2))
    process.exit(1)
  }

  console.log('✅ Email đã được gửi thành công!')
  console.log('   Email ID:', data?.id)
  console.log('')
  console.log('👉 Kiểm tra inbox:', toEmail)
  console.log('   (Nếu dùng sandbox onboarding@resend.dev, email chỉ gửi được tới email của chủ tài khoản Resend)')
}

main().catch((err) => {
  console.error('❌ Lỗi không mong muốn:', err)
  process.exit(1)
})

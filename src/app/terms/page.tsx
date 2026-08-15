import type { Metadata } from 'next'
import { LegalDocument } from '@/components/legal/LegalDocument'

export const metadata: Metadata = {
  title: 'Điều khoản sử dụng - Hình học 3D',
  description: 'Điều khoản dành cho người học, giáo viên và quản trị viên Hình học 3D.',
}

export default function TermsPage() {
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim()

  return (
    <LegalDocument
      eyebrow="Nguyên tắc sử dụng"
      title="Điều khoản sử dụng"
      intro="Khi sử dụng Hình học 3D, người học, giáo viên và quản trị viên đồng ý tuân thủ các nguyên tắc dưới đây."
    >
      <section>
        <h2>1. Mục đích của hệ thống</h2>
        <p>Hình học 3D là nền tảng học tập dành cho chương trình Hình học Khối 7–9. Mô hình, ví dụ, công thức và bài tập hỗ trợ quá trình học và không thay thế trách nhiệm hướng dẫn của giáo viên.</p>
      </section>

      <section>
        <h2>2. Tài khoản</h2>
        <p>Người dùng cần cung cấp thông tin đúng, giữ bí mật mật khẩu và không chia sẻ tài khoản. Học sinh cần dùng mã của giáo viên phụ trách khi đăng ký. Giáo viên hoặc quản trị viên có thể đặt lại mật khẩu theo đúng phạm vi quản lý.</p>
      </section>

      <section>
        <h2>3. Hành vi được chấp nhận</h2>
        <p>Không được truy cập tài khoản của người khác, phá hoại hoạt động hệ thống, tự động gửi yêu cầu gây quá tải, hoặc dùng nội dung và dữ liệu học sinh ngoài mục đích giáo dục được cho phép.</p>
      </section>

      <section>
        <h2>4. Nội dung và kết quả học tập</h2>
        <p>Điểm số và phản hồi trên hệ thống dùng để hỗ trợ học tập. Giáo viên quyết định cách sử dụng các kết quả này trong hoạt động giảng dạy và đánh giá.</p>
      </section>

      <section>
        <h2>5. Vận hành và thay đổi</h2>
        <p>Hệ thống có thể được bảo trì hoặc cập nhật để cải thiện chất lượng, an toàn và nội dung. Nếu điều khoản thay đổi đáng kể, ngày cập nhật sẽ được ghi rõ trên trang này.</p>
      </section>

      <section>
        <h2>6. Liên hệ</h2>
        <p>{supportEmail
          ? <>Gửi câu hỏi về điều khoản tới <a href={`mailto:${supportEmail}`}>{supportEmail}</a> hoặc trao đổi với giáo viên phụ trách.</>
          : 'Câu hỏi về điều khoản được tiếp nhận qua giáo viên phụ trách hoặc quản trị viên của hệ thống.'}</p>
      </section>
    </LegalDocument>
  )
}

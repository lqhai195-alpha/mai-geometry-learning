import type { Metadata } from 'next'
import { LegalDocument } from '@/components/legal/LegalDocument'

export const metadata: Metadata = {
  title: 'Quyền riêng tư - Hình khối trong thực tiễn',
  description: 'Cách Hình khối trong thực tiễn thu thập, sử dụng và bảo vệ dữ liệu học tập.',
}

export default function PrivacyPage() {
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim()

  return (
    <LegalDocument
      eyebrow="Dữ liệu học tập"
      title="Quyền riêng tư"
      intro="Chúng tôi chỉ thu thập những dữ liệu cần thiết để vận hành lớp học, theo dõi tiến bộ và hỗ trợ học sinh."
    >
      <section>
        <h2>1. Dữ liệu được thu thập</h2>
        <p>Hệ thống có thể lưu họ tên, tên đăng nhập, mối liên hệ với giáo viên phụ trách, số liên hệ do giáo viên cung cấp, tiến trình học, điểm số, câu trả lời và kết quả luyện tập. Học sinh không bị yêu cầu cung cấp email để tạo tài khoản.</p>
      </section>

      <section>
        <h2>2. Mục đích sử dụng</h2>
        <p>Dữ liệu được dùng để xác thực tài khoản, lưu tiến độ, chấm bài, giải thích kết quả và giúp giáo viên hoặc quản trị viên hỗ trợ học sinh. Dữ liệu không được dùng cho quảng cáo hay tiếp thị.</p>
      </section>

      <section>
        <h2>3. Cookie và phiên đăng nhập</h2>
        <p>Hệ thống sử dụng cookie phiên thiết yếu để duy trì trạng thái đăng nhập và bảo vệ tài khoản. Cookie này không phục vụ theo dõi quảng cáo.</p>
      </section>

      <section>
        <h2>4. Quyền truy cập và bảo vệ</h2>
        <p>Học sinh chỉ xem dữ liệu học tập của mình và số liên hệ của giáo viên mà mình đã đăng ký theo mã. Giáo viên xem dữ liệu của học sinh thuộc phạm vi phụ trách; quản trị viên truy cập theo nhu cầu vận hành và hỗ trợ. Hệ thống áp dụng phân quyền tài khoản và ghi nhận các thao tác quản trị quan trọng.</p>
      </section>

      <section>
        <h2>5. Chỉnh sửa hoặc xóa dữ liệu</h2>
        <p>Học sinh, phụ huynh hoặc người giám hộ có thể đề nghị kiểm tra, chỉnh sửa hoặc xóa dữ liệu thông qua giáo viên phụ trách hay quản trị viên.</p>
      </section>

      <section>
        <h2>6. Thời gian lưu giữ</h2>
        <p>Dữ liệu được lưu trong thời gian tài khoản còn phục vụ việc học và quản lý lớp. Tài khoản ngừng sử dụng được chuyển vào trạng thái lưu trữ để khóa đăng nhập nhưng vẫn bảo toàn lịch sử học tập. Thông thường, tài khoản học sinh được giữ trong khu vực có thể khôi phục ít nhất 30 ngày trước khi quản trị viên được phép xóa vĩnh viễn; bản sao lưu có thể được giữ thêm một thời gian giới hạn để bảo đảm khả năng khôi phục và xử lý sự cố.</p>
      </section>

      <section>
        <h2>7. Nhà cung cấp hạ tầng</h2>
        <p>Hệ thống sử dụng Cloudflare để vận hành ứng dụng và Turso để lưu trữ cơ sở dữ liệu. Khi tính năng Hỏi đáp cùng AI được bật và người dùng gửi câu hỏi, nội dung câu hỏi, một phần hội thoại gần đây và ngữ cảnh bài học sẽ được gửi tới DeepSeek để tạo câu trả lời. Đoạn chat được lưu theo tài khoản để xem lại và có thể xóa trong giao diện. Người dùng không nên nhập họ tên, số điện thoại hay thông tin riêng tư vào khung chat. Dữ liệu học sinh không được bán, cho thuê hoặc chia sẻ cho mục đích quảng cáo.</p>
      </section>

      <section>
        <h2>8. Dữ liệu của học sinh nhỏ tuổi</h2>
        <p>Tài khoản học sinh được sử dụng trong phạm vi học tập dưới sự hướng dẫn của giáo viên và sự đồng hành của phụ huynh hoặc người giám hộ khi cần. Phụ huynh hoặc người giám hộ có thể yêu cầu xem, chỉnh sửa hay xóa dữ liệu của học sinh qua giáo viên phụ trách hoặc kênh liên hệ của hệ thống.</p>
      </section>

      <section>
        <h2>9. Liên hệ</h2>
        <p>{supportEmail
          ? <>Gửi yêu cầu về dữ liệu tới <a href={`mailto:${supportEmail}`}>{supportEmail}</a> hoặc liên hệ giáo viên phụ trách.</>
          : 'Mọi yêu cầu về dữ liệu được tiếp nhận qua giáo viên phụ trách hoặc quản trị viên của hệ thống.'}</p>
      </section>
    </LegalDocument>
  )
}

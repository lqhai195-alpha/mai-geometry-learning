# Bàn giao hạ tầng production

> Địa chỉ production từ 03/10/2026: <https://hinhhoc3d.pages.dev>. Link Workers
> trong snapshot bên dưới đã tắt. Xem [cấu hình Pages hiện tại](PAGES_PRODUCTION.md).

Cập nhật: 27/08/2026 (Asia/Ho_Chi_Minh)

> Đây là snapshot bàn giao hạ tầng trước kiến trúc Management V2 ngày 16/08/2026. Không dùng số migration hoặc trạng thái quản trị trong tài liệu này để kết luận Management V2 đã triển khai. Nguồn chuẩn mới là MANAGEMENT_WORKSPACE_ARCHITECTURE.md, MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md và MANAGEMENT_MIGRATION_ACCEPTANCE_PLAN.md.

## Trạng thái

Bản nghiệm thu kỹ thuật đã được triển khai thành công. Đây chưa phải xác nhận go-live cuối, vì nội dung chín bài học, trang pháp lý và người duyệt vẫn đang ở trạng thái chờ chủ sở hữu xác nhận.

## Cloudflare

- Tài khoản dự án: `hinhhoc3d.dn@gmail.com`
- Worker: `mai-geometry-learning`
- URL: <https://mai-geometry-learning.hinhhoc3d-dn.workers.dev>
- Version nghiệm thu kỹ thuật: `0dc09a57-ee6b-4f66-a798-01979bfc1859`
- Secret runtime: `AUTH_SECRET`, `TURSO_URL`, `TURSO_AUTH_TOKEN`
- Công cụ legacy: tắt; API quản trị cũ trả `404`
- Observability: đã bật log và trace lấy mẫu trong `wrangler.production.jsonc`

### Giới hạn CPU trong giai đoạn phát triển

- Tài khoản đang dùng Workers Free với giới hạn 10 ms CPU cho mỗi request. Trang server chỉ đọc session đã ký để dựng shell; không gọi Turso chỉ để hiển thị điều hướng và hồ sơ cơ bản.
- API dữ liệu vẫn xác minh trạng thái tài khoản trên Turso. Kết quả xác minh được giữ tối đa 5 giây trong từng Worker isolate và các request đồng thời dùng chung một truy vấn; reset mật khẩu hoặc lưu trữ tài khoản sẽ xóa cache ngay.
- Khi hệ thống bắt đầu có người dùng thật hoặc lưu lượng đồng thời, chuyển Workers Paid vẫn là phương án vận hành chuẩn; tối ưu hiện tại chỉ giúp giai đoạn phát triển ổn định hơn trên Free.
- Không dùng `wrangler rollback` độc lập cho bản OpenNext đã thay đổi assets. Worker version và `.open-next/assets` phải được build/deploy cùng một commit để tránh lệch `BUILD_ID` hoặc chunk JavaScript.

## Turso

- Tổ chức: `hinhhoc3d`
- Database: `mai-geometry-production`
- Group: `apac-production`
- Region: `aws-ap-northeast-1` (Tokyo)
- Migration: 23 (`0022_security_outboxes_and_invites.sql` là migration mới nhất)
- Dữ liệu kiểm tra: 35 hình khối, 61 ví dụ theo hình

## Tài khoản quản trị

- Tên đăng nhập: `hinhhoc3d.dn@gmail.com`
- Mật khẩu tạm được sinh ngẫu nhiên và chỉ lưu trong macOS Keychain.
- Keychain service: `mai-geometry-learning-production-admin`
- Tài khoản đang có `mustChangePassword = true`; lần đăng nhập đầu sẽ chuyển thẳng tới trang đổi mật khẩu.
- Mật khẩu, token và cookie không được ghi trong tài liệu hoặc source.

## An ninh đã thực hiện

- Vô hiệu hóa toàn bộ token Turso cũ của group và cấp token production mới.
- Xoay `AUTH_SECRET`, làm mất hiệu lực toàn bộ cookie phiên cũ.
- Thay mật khẩu quản trị và tăng `passwordVersion`.
- Xóa credential bootstrap cũ khỏi `.env.local`.
- Build Cloudflare khi `.env.local` được tách khỏi thư mục và quét gói `.open-next` trước khi deploy.
- Vbee chỉ dùng để tạo audio offline; Worker không có credential Vbee.
- Trong giai đoạn chuyển tiếp, `ALLOW_LEGACY_TEACHER_CODES=true` để mã giáo viên 4 số hiện hữu tiếp tục hoạt động song song với invite token.
- Số điện thoại giáo viên được chuẩn hóa dạng `+84`, chỉ học sinh được gán đúng giáo viên mới lấy được qua API liên hệ.
- Nhật ký cập nhật liên hệ chỉ ghi nhận thao tác, không lưu số điện thoại trong metadata audit.

## Kết quả kiểm tra

- TypeScript: đạt
- Vitest: 66 file, 272 bài kiểm tra, tất cả đạt
- OpenNext production build: đạt
- Quét secret trong build: đạt
- Trang chủ production: HTTP `200`
- API liên hệ khi chưa đăng nhập: HTTP `401`
- Trang quản trị khi chưa đăng nhập: chuyển hướng HTTP `307`
- Integration test xác nhận luồng admin tạo giáo viên có số liên hệ, giáo viên tự cập nhật và học sinh được gán đọc được số mới.
- Payload quản trị có đủ `phoneNumber` và `displayPhone` cho danh sách giáo viên.
- Trang cần đăng nhập: chuyển tới popup auth đúng thiết kế
- Audio Vbee của cả chín bài: truy cập thành công qua HTTP `200`
- Trang chủ desktop, tablet 768 px và mobile 390 px: không tràn ngang
- Backup/restore drill 27/08/2026: snapshot Turso 5,8 MB, restore SQLite đạt `PRAGMA integrity_check = ok`, 23 migration được ghi nhận.

## Việc còn chờ chủ sở hữu

1. Duyệt nội dung chín bài học và giọng đọc.
2. Duyệt trang Quyền riêng tư và Điều khoản sử dụng.
3. Đăng nhập bằng tài khoản quản trị và chọn mật khẩu chính thức.
4. Ghi `approvedBy`, `approvedAt` và trạng thái các bài vào `docs/production-release-status.json` sau khi duyệt thực tế.
5. Chạy cổng release cuối và smoke test đầy đủ chín bài học.

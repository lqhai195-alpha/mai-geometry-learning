# Checklist phát hành production

Bản phát hành 01/10/2026 đã được chủ dự án duyệt nội dung hiện tại và đưa lên product.
Chỉ đánh dấu hoàn tất những mục đã kiểm tra thực tế. Các mục còn trống là việc theo dõi
cho đợt tiếp theo, gồm rà soát chi tiết nội dung cùng cô Mai.

## 1. Nội dung bài học

- [x] Chủ dự án duyệt phát hành nội dung hiện tại của chín hình khối ngày 01/10/2026; cô Mai sẽ rà lại 169 câu hỏi ở đợt sau.
- [x] Cập nhật `docs/production-release-status.json` theo xác nhận của chủ dự án cho bản phát hành này.
- [ ] Cô Mai kiểm tra chi tiết công thức, ký hiệu, ví dụ, đáp án, lời giải và giọng đọc Vbee ở đợt nội dung tiếp theo.

## 2. Tài khoản và pháp lý

- [x] Chủ sở hữu đã duyệt baseline Quyền riêng tư và Điều khoản sử dụng; phải bổ sung policy Management V2 trước cutover dữ liệu mới.
- [x] Chốt email hỗ trợ công khai: `hinhhoc3d.dn@gmail.com`.
- [x] Xoay token Turso, `AUTH_SECRET` và mật khẩu quản trị; vô hiệu hóa token Turso cũ.
- [x] Không đưa credential Vbee vào Worker; production chỉ phục vụ các file audio đã tạo sẵn.
- [x] Tài khoản quản trị không còn dùng mật khẩu mặc định và bắt buộc đổi mật khẩu ở lần đăng nhập đầu.

## 3. Database production

- [x] Tạo database Turso riêng cho production; không dùng database local hoặc preview.
- [x] Chạy đủ 24 migration trên database production, gồm `0023_archive_ai_question_bank.sql` ngày 01/10/2026.
- [x] Seed lại kho đề: 169 câu không do AI tạo ở trạng thái `published`, 1.631 câu AI ở trạng thái `archived`.
- [x] Management V2: rehearsal additive migration trên database clone, restore đạt và verification V1-V7 đạt.
- [x] Management V2: migration 0016 + backfill Turso production và verification V1-V7 đạt.
- [x] Management V2: dual-write, so sánh legacy/V2 và bật V2_READ + V2_UI trên production.
- [x] Management V2: reconciliation 11/11 đạt, conflict report và foreign-key violation bằng 0 trước phát hành.
- [x] Management V2: giữ nguyên bảng cũ trong giai đoạn pilot; chưa contract/drop để còn đường đối soát và rollback.
- [ ] Tạo tài khoản giáo viên/chốt mã giáo viên cho chủ sở hữu; gán các tài khoản học sinh chuyển từ dữ liệu cũ vào đúng giáo viên.
- [ ] Chốt người phụ trách dữ liệu production.

## 4. Kiểm thử phát hành

- [x] `pnpm typecheck`
- [x] `pnpm test` (437/437 bài kiểm tra)
- [x] Production/OpenNext build tự tách `.env.local`, loại biến runtime khỏi môi trường build và qua quét rò rỉ secret.
- [x] `pnpm production:ready`
- [x] `pnpm cf:build:production`
- [ ] Kiểm tra desktop, tablet và mobile: trang chủ, đăng ký, đăng nhập, chín bài học, nộp bài, trang quản trị, đặt lại mật khẩu, trang pháp lý.
- [x] Trang chủ đã qua smoke test desktop, tablet và mobile, không tràn ngang.
- [x] Xác nhận `/practice` và `/exams` hoạt động trong production; API quản trị cũ trả `404`.

## 5. Phát hành

- [x] Đã điền `approvedBy`, `approvedAt` và trạng thái curriculum trong `docs/production-release-status.json`.
- [x] Cấu hình secret cho Worker production, gồm Turso, xác thực và R2 private; không ghi secret vào Git.
- [x] `pnpm deploy:production` chỉ chạy sau khi cổng kiểm tra trả về `Production release gate: sẵn sàng.`
- [x] Kiểm tra smoke test kỹ thuật trên Worker production: trang công khai, auth, Turso, redirect đổi mật khẩu và phân quyền đều hoạt động.
- [x] Bản phát hành 01/10/2026: Worker version `0ca7728c-fd03-4fe5-913d-8b57e5ef1191`; trang chủ và `/api/auth/me` trả `200`, API học sinh chưa đăng nhập trả `401`, ảnh mới trả `200`.

## 6. Sau khi phát hành

- [ ] Thiết lập lịch sao lưu/export phù hợp khi hệ thống bắt đầu có dữ liệu học sinh thật.
- [x] Xuất snapshot production ngày 27/08/2026, khôi phục sang SQLite tạm, `PRAGMA integrity_check = ok`, đối chiếu schema và migration journal.
- [x] Xuất snapshot trước migration `0023` ngày 01/10/2026 tại `.local-data/release-2026-10-01/`; bản sao có `integrity_check = ok`, 23 migration và 1.800 câu trước cập nhật.
- [ ] Ghi rõ người phụ trách, tần suất sao lưu và quy trình khôi phục định kỳ khi có dữ liệu học sinh thật.

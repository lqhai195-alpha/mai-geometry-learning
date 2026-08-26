# Checklist phát hành production

Tài liệu này là cổng chặn phát hành. Không đánh dấu hoàn tất nếu chưa kiểm tra thực tế.

## 1. Nội dung bài học

- [ ] Giáo viên/chủ sở hữu duyệt từng bài: hình hộp chữ nhật, hình lập phương, lăng trụ tam giác, lăng trụ tứ giác, chóp tam giác, chóp tứ giác đều, hình trụ, hình nón và hình cầu.
- [ ] Kiểm tra công thức, ký hiệu, ví dụ, đáp án, lời giải và giọng đọc Vbee.
- [ ] Cập nhật từng trạng thái trong `docs/production-release-status.json` thành `approved` sau khi có xác nhận.

## 2. Tài khoản và pháp lý

- [x] Chủ sở hữu đã duyệt baseline Quyền riêng tư và Điều khoản sử dụng; phải bổ sung policy Management V2 trước cutover dữ liệu mới.
- [x] Chốt email hỗ trợ công khai: `hinhhoc3d.dn@gmail.com`.
- [x] Xoay token Turso, `AUTH_SECRET` và mật khẩu quản trị; vô hiệu hóa token Turso cũ.
- [x] Không đưa credential Vbee vào Worker; production chỉ phục vụ các file audio đã tạo sẵn.
- [x] Tài khoản quản trị không còn dùng mật khẩu mặc định và bắt buộc đổi mật khẩu ở lần đăng nhập đầu.

## 3. Database production

- [x] Tạo database Turso riêng cho production; không dùng database local hoặc preview.
- [x] Chạy đủ 23 migration hiện tại trên database production, gồm migration `0019_practical_projects.sql` cho hai bước thực hành và `0021–0022` cho scope bài tập, invite và outbox.
- [x] Management V2: rehearsal additive migration trên database clone, restore đạt và verification V1-V7 đạt.
- [x] Management V2: migration 0016 + backfill Turso production và verification V1-V7 đạt.
- [x] Management V2: dual-write, so sánh legacy/V2 và bật V2_READ + V2_UI trên production.
- [x] Management V2: reconciliation 11/11 đạt, conflict report và foreign-key violation bằng 0 trước phát hành.
- [x] Management V2: giữ nguyên bảng cũ trong giai đoạn pilot; chưa contract/drop để còn đường đối soát và rollback.
- [ ] Tạo tài khoản giáo viên/chốt mã giáo viên cho chủ sở hữu; gán các tài khoản học sinh chuyển từ dữ liệu cũ vào đúng giáo viên.
- [ ] Chốt người phụ trách dữ liệu production.

## 4. Kiểm thử phát hành

- [x] `pnpm typecheck`
- [x] `pnpm test` (352/352 bài kiểm tra)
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

## 6. Sau khi phát hành

- [ ] Thiết lập lịch sao lưu/export phù hợp khi hệ thống bắt đầu có dữ liệu học sinh thật.
- [x] Xuất snapshot production ngày 27/08/2026, khôi phục sang SQLite tạm, `PRAGMA integrity_check = ok`, đối chiếu schema và migration journal.
- [ ] Ghi rõ người phụ trách, tần suất sao lưu và quy trình khôi phục định kỳ khi có dữ liệu học sinh thật.

# Quy trình phát hành production

Áp dụng cho ứng dụng Next.js/OpenNext trên Worker `mai-geometry-learning`. Pages `hinhhoc3d` phục vụ <https://hinhkhoithcs3d.com> và chuyển tiếp qua service binding `APP`. Thực hiện từ thư mục gốc repository, trên nhánh `main` sạch sau khi commit.

## 1. Rà soát thay đổi

- Xác định route, quyền truy cập, nội dung học tập, schema và assets bị ảnh hưởng. Không xóa test còn bảo vệ hành vi đang chạy.
- Kiểm tra migration mới theo thứ tự trong `drizzle/meta/_journal.json`; thử trên bản sao database trước khi áp dụng vào production.
- Nếu sửa kiến thức hoặc đáp án bài học, cập nhật `docs/production-release-status.json` theo kết quả duyệt nội dung. Không tự chuyển trạng thái `pending` thành `approved`.
- Xác nhận không có secret, dữ liệu học sinh, file tạm hay bản sao database trong diff.

## 2. Kiểm thử và dữ liệu

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm production:ready:cloudflare
```

`production:ready:cloudflare` xác minh tên các secret trên Worker và trạng thái duyệt release; nó không kiểm tra giá trị secret hay schema database. Trước migration production, tạo bản sao lưu có thể khôi phục và đối chiếu database đích. Chạy `pnpm db:migrate` chỉ khi `.env.local` trỏ đúng database production và migration đã được thử trên bản sao. Ghi lại số migration đã áp dụng.

## 3. Triển khai

```bash
pnpm deploy:production
```

Lệnh trên build và triển khai Worker cùng assets. Chỉ chạy `pnpm deploy:pages` khi `deploy/pages` hoặc service binding thay đổi. Không rollback riêng Worker nếu assets của OpenNext thay đổi; khôi phục bằng một bản build đồng bộ mã và assets.

## 4. Kiểm tra sau triển khai

- Trang chủ trên Pages trả `200`; CSS, JavaScript và các tệp âm thanh mới tải được.
- Trang học yêu cầu đăng nhập chuyển về màn hình đăng nhập trên cùng tên miền; API học sinh chưa đăng nhập trả `401`.
- Kiểm tra một luồng đăng nhập, mở bài học, nộp bài và quyền xem theo lớp nếu đợt phát hành thay đổi các luồng đó. Dùng tài khoản kiểm thử được cấp quyền; không ghi thông tin cá nhân vào log phát hành.
- Worker URL cũ tiếp tục trả `404`; tên miền chính, `www` và Pages URL vẫn truy cập được.
- Ghi commit, thời điểm, Worker version, kết quả smoke test và tình trạng migration vào nhật ký phát hành của đợt tương ứng.

Nếu bước kiểm tra thất bại, dừng thay đổi tiếp theo, xác định phạm vi ảnh hưởng và triển khai lại bản đã kiểm chứng sau khi đánh giá tương thích schema. Không đảo ngược migration dữ liệu bằng cách xóa bảng hoặc cột khi chưa có phương án khôi phục.

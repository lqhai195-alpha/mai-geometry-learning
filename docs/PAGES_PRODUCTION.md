# Địa chỉ production

Cập nhật ngày 03/10/2026 theo yêu cầu chủ dự án.

Website dùng trực tiếp **https://hinhhoc3d.pages.dev**. Pages gọi Worker
`mai-geometry-learning` qua service binding `APP`, giữ nguyên URL, phương thức,
body và cookie của request. Không có redirect tới địa chỉ Workers.

Worker tiếp tục chạy ứng dụng Next.js/OpenNext, dùng database và R2 hiện có.
Địa chỉ `mai-geometry-learning.hinhhoc3d-dn.workers.dev` và các URL preview của
Worker đã tắt. `workers_dev: false` và `preview_urls: false` trong
`wrangler.production.jsonc` bảo đảm deploy sau không bật lại các địa chỉ này.

## Triển khai

- Thay đổi ứng dụng: `pnpm deploy:production` như trước.
- Thay đổi lớp Pages: `pnpm deploy:pages`.
- Pages project: `hinhhoc3d`, production branch: `main`.
- Cấu hình Pages nằm trong `deploy/pages/wrangler.jsonc`.
- Pages chỉ phục vụ hostname chính; các hostname deployment/branch trả `404`.
- Không xóa Worker `mai-geometry-learning`: đây là ứng dụng được Pages gọi nội bộ.

Người dùng đăng nhập lại trên tên miền mới vì cookie thuộc tên miền cũ.

## Kiểm tra sau khi chuyển

- Trang chủ, API `/api/auth/me` và các tệp CSS/JavaScript: `200` trên Pages.
- Trang bài học chưa đăng nhập: `307` về màn hình đăng nhập trên chính Pages.
- API học sinh chưa đăng nhập: `401`.
- Trang chủ và `/api/auth/me` trên link Workers cũ: `404`, không redirect.
- Giao diện trang chủ đã được mở và kiểm tra trong trình duyệt.

Các kiểm tra trên chưa bao gồm đăng nhập bằng tài khoản thật và nộp sản phẩm.

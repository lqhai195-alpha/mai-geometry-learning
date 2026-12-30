# Thông tin vận hành production

Tài liệu này mô tả hệ thống hiện hành. Các mốc phát hành, số liệu kiểm thử và bản sao dữ liệu cũ được giữ trong lịch sử Git, không dùng làm trạng thái production hiện tại.

## Thành phần

| Thành phần | Cấu hình | Vai trò |
| --- | --- | --- |
| Pages | `deploy/pages/wrangler.jsonc`, project `hinhhoc3d` | Tên miền chính `https://hinhkhoithcs3d.com`; `www` và `hinhhoc3d.pages.dev` vẫn hoạt động; service binding `APP` tới Worker. |
| Worker | `wrangler.production.jsonc`, service `mai-geometry-learning` | Chạy Next.js/OpenNext và phục vụ assets. `workers_dev` và `preview_urls` tắt. |
| Database | Turso production | Tài khoản, lớp học, tiến trình, bài làm và nội dung có trạng thái. Schema quản lý bằng `drizzle/`. |
| Media | R2 bucket private `mai-practical-private` | Lưu media bài thực hành; truy cập qua các route có kiểm quyền. |
| Audio bài học | `public/audio/` | MP3 được tạo trước khi build; Worker không cần credential Vbee. |

Các giá trị bí mật như `AUTH_SECRET`, thông tin Turso, R2 và khóa dịch vụ ngoài nằm trong secret của Worker. `.env.local` chỉ dành cho máy vận hành và không được commit. `pnpm production:ready:cloudflare` kiểm tra tên secret cần thiết trước release.

## Triển khai và sự cố

Quy trình kiểm thử, migration, triển khai và smoke test nằm trong [`PRODUCTION_RELEASE_CHECKLIST.md`](PRODUCTION_RELEASE_CHECKLIST.md). Cấu trúc địa chỉ và cách triển khai Pages nằm trong [`PAGES_PRODUCTION.md`](PAGES_PRODUCTION.md).

Giữ mã ứng dụng và assets OpenNext cùng một bản build. Khi cần khôi phục, kiểm tra khả năng tương thích với schema production rồi build/deploy lại commit đã kiểm chứng. Các migration đã áp dụng và dữ liệu người dùng phải được xử lý riêng; không dùng rollback Worker để đảo ngược database.

Quyền xem bài nộp được kiểm tại API theo người dùng, giáo viên và lớp. Sau thay đổi về phân quyền, kiểm tra cả trường hợp được phép và bị từ chối trước khi kết thúc release.

# Địa chỉ và định tuyến production

Địa chỉ chính của ứng dụng là <https://hinhkhoithcs3d.com>. `www.hinhkhoithcs3d.com` và địa chỉ cũ <https://hinhhoc3d.pages.dev> cũng phục vụ ứng dụng. DNS của tên miền riêng dùng Cloudflare nameserver `veda.ns.cloudflare.com` và `yew.ns.cloudflare.com`; tên miền vẫn được đăng ký tại Mắt Bão. Cloudflare Pages project `hinhhoc3d` chuyển tiếp request tới Worker `mai-geometry-learning` qua service binding `APP`; URL, phương thức, body và cookie được giữ nguyên. Worker chạy Next.js/OpenNext, kết nối Turso và R2.

Cấu hình Pages nằm trong `deploy/pages/wrangler.jsonc`. Cấu hình Worker nằm trong `wrangler.production.jsonc`; `workers_dev: false` và `preview_urls: false` giữ địa chỉ Worker ngoài truy cập công khai. Không xóa Worker vì Pages phụ thuộc vào service này.

## Khi triển khai

- Thay đổi ứng dụng hoặc assets: chạy `pnpm deploy:production` sau các bước trong [`PRODUCTION_RELEASE_CHECKLIST.md`](PRODUCTION_RELEASE_CHECKLIST.md).
- Thay đổi lớp Pages hoặc binding: chạy thêm `pnpm deploy:pages` sau khi Worker đã sẵn sàng.
- Giữ Pages production branch là `main`. Không dùng URL deployment hoặc branch làm địa chỉ chia sẻ cho người dùng.

## Kiểm tra định tuyến

- Trang chủ và assets trên tên miền chính, `www` và Pages trả `200` qua HTTPS.
- Trang học chưa đăng nhập chuyển về màn hình đăng nhập trên cùng tên miền; API học sinh chưa đăng nhập trả `401`.
- Trang chủ và API trên hostname Workers cũ trả `404`.
- Sau thay đổi xác thực, kiểm tra đăng nhập và cookie trên Pages bằng tài khoản kiểm thử.

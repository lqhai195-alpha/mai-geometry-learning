# Mai Geometry Learning

Ứng dụng học hình học 3D bằng tiếng Việt cho Khối 7–9. Học sinh khám phá mô hình, học công thức, luyện tập và nộp sản phẩm; giáo viên quản lý lớp và theo dõi bài làm.

Website: <https://hinhhoc3d.pages.dev>. Repository công khai để xem mã nguồn; tài khoản chủ dự án giữ quyền ghi.

## Công nghệ và cấu trúc

- Next.js 15, React 19, TypeScript và Three.js cho giao diện học tập.
- Drizzle ORM và Turso cho dữ liệu; Cloudflare Worker chạy ứng dụng, Pages giữ tên miền công khai và chuyển tiếp tới Worker.
- `src/app`: trang và HTTP routes; `src/modules`: nghiệp vụ; `src/components`: giao diện; `src/db`: schema và truy cập dữ liệu; `scripts`: lệnh bảo trì, seed và phát hành.
- `drizzle`: migration. Không sửa migration đã áp dụng; thêm migration mới và kiểm thử trên bản sao dữ liệu trước khi chạy production.

Kiến trúc và hợp đồng nghiệp vụ nằm trong [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Xem [`docs/README.md`](docs/README.md) để tìm tài liệu theo mục đích.

## Chạy tại máy

Yêu cầu Node.js 22 và pnpm 11.8.0 trở lên.

```bash
corepack enable
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm setup
pnpm dev
```

Điền các biến cần thiết trong `.env.local` trước khi chạy `pnpm setup`. Không đưa secret, bản sao database hoặc dữ liệu học sinh vào Git.

`NEXT_PUBLIC_APP_MODE` chọn một trong ba chế độ:

| Giá trị | Mục đích |
| --- | --- |
| `development` | Phát triển với tài khoản và database local. |
| `preview` | Xem nội dung công khai ở chế độ chỉ đọc; chặn tài khoản, mutation và dịch vụ trả phí. |
| `production` | Ứng dụng có xác thực, dữ liệu người dùng và các cổng bảo mật production. |

## Kiểm tra thay đổi

```bash
pnpm typecheck
pnpm test
pnpm build
```

Các bài test trong `src/**/*.test.ts(x)` và `scripts/**/*.test.ts` là kiểm chứng hành vi. Chỉ bỏ test khi chức năng tương ứng đã được gỡ và không còn hợp đồng cần bảo vệ.

## Phát hành

Production dùng Worker `mai-geometry-learning`, Turso và R2 riêng; Pages `hinhhoc3d` chuyển tiếp request qua service binding `APP`. Cấu hình tương ứng là `wrangler.production.jsonc` và `deploy/pages/wrangler.jsonc`.

Trước mỗi đợt phát hành, chạy quy trình tại [`docs/PRODUCTION_RELEASE_CHECKLIST.md`](docs/PRODUCTION_RELEASE_CHECKLIST.md). Tóm tắt các lệnh:

```bash
pnpm typecheck
pnpm test
pnpm production:ready:cloudflare
pnpm deploy:production
```

`deploy:production` build và phát hành Worker cùng assets. Chỉ chạy `pnpm deploy:pages` khi lớp Pages thay đổi. Migration production cần bản sao lưu, kiểm thử và chạy riêng trước khi phát hành mã phụ thuộc vào schema mới. Hướng dẫn địa chỉ và xác minh sau triển khai: [`docs/PAGES_PRODUCTION.md`](docs/PAGES_PRODUCTION.md).

Nội dung bài học được duyệt trong `docs/production-release-status.json`. Khi sửa nội dung có ảnh hưởng đến kiến thức hoặc đáp án, chuyển bài liên quan về `pending` cho đến khi được duyệt lại.

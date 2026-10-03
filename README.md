# Mai Geometry Learning

Nền tảng học hình học tương tác 3D bằng tiếng Việt cho học sinh Khối 7–9. Dự án kết hợp bài học có cấu trúc, công cụ tạo hình, bài tập và các mô-đun hỗ trợ học tập có thể thay thế.

Website production: <https://hinhhoc3d.pages.dev>. Cấu hình địa chỉ và cách triển khai: [Pages production](docs/PAGES_PRODUCTION.md).

## Trạng thái

Đây là codebase độc lập để phát triển sản phẩm mới. Tài liệu audit/nghiên cứu nội bộ được lưu ngoài thư mục dự án và không tham gia build hoặc deploy.

Các ưu tiên kiến trúc hiện tại:

1. Điểm và kết quả học tập do server xác định.
2. Một hành trình sản phẩm ưu tiên học sinh; teacher/classroom không phải UX đích ở giai đoạn hiện tại.
3. Chế độ công khai chỉ đọc, không mở mutation hoặc dịch vụ trả phí.
4. Domain logic tách khỏi giao diện và framework.
5. Lớp 6 và shape ngoài curriculum Khối 7–9 không xuất hiện trong API/UI học sinh.
6. Thay đổi quan trọng phải có test và release gate.

## Kiến trúc

```text
src/
├── app/                    # Next.js routes và API adapters
├── core/                   # Cấu hình, HTTP và security dùng toàn hệ thống
├── modules/                # Nghiệp vụ theo bounded context
│   └── assessment/
│       ├── domain/         # Question model, grading, lesson assessment
│       └── infrastructure/ # Database-backed question repository
├── components/             # Presentation/UI hiện tại
├── db/                     # Drizzle schema, client và repositories
├── lib/                    # Geometry engine và thư viện dùng chung
├── services/               # AI, TTS, notification và external services
└── types/                  # Shared transport/geometry types
```

Hướng phát triển tiếp theo là chuyển dần các miền `identity`, `classroom`, `curriculum`, `assessment`, `notification` và `ai-tutor` vào `src/modules`, không thực hiện một lần rewrite toàn bộ.

## Chế độ chạy

Biến `NEXT_PUBLIC_APP_MODE` nhận một trong ba giá trị:

| Mode | Mục đích | Quyền truy cập |
|---|---|---|
| `development` | Làm việc local | Auth và DB theo cấu hình local |
| `preview` | Website Cloudflare công khai để xem UI/nội dung | Chỉ curriculum tĩnh/read-only; chặn account, mutation, AI/TTS |
| `production` | Hệ thống có người dùng thật | Bắt buộc auth, DB và các security gate |

## Cài đặt local

Yêu cầu Node 22 LTS và pnpm 11.8.0.

```bash
corepack enable
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm setup
pnpm dev
```

Các secret, database URL và API key chỉ đặt trong `.env.local`/secret manager, không đưa vào source.

## Quality gates

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm check
```

## Cloudflare công khai

`wrangler.jsonc` chỉ dùng khi cần tạo một bản curriculum tĩnh, không có tài khoản hay dữ liệu người học. Dự án không còn phụ thuộc vào Worker preview cũ.

```bash
pnpm cf:build:preview
pnpm deploy:preview
```

Không dùng cấu hình công khai cho production có tài khoản hoặc dữ liệu học sinh.

## Cloudflare production

Production dùng Worker và database Turso riêng thuộc tài khoản dự án, được khai báo trong `wrangler.production.jsonc`.

Production hiện hành: <https://mai-geometry-learning.hinhhoc3d-dn.workers.dev>

Mốc phát hành tạm thời được duyệt ngày 15/08/2026. Chín bài học sẽ tiếp tục được hiệu chỉnh; khi nội dung một bài thay đổi đáng kể, trạng thái bài đó trong `docs/production-release-status.json` phải được đưa về `pending` cho đến khi được duyệt lại. Kiểm tra sao lưu/khôi phục là hạng mục sau phát hành ở giai đoạn hiện tại.

```bash
pnpm production:ready
pnpm cf:build:production
pnpm deploy:production
```

Không phát hành go-live cuối bằng `pnpm deploy:production` trước khi cổng release trả về `Production release gate: sẵn sàng.`. Quy trình đầy đủ nằm trong [`docs/PRODUCTION_RELEASE_CHECKLIST.md`](docs/PRODUCTION_RELEASE_CHECKLIST.md).

## Nguyên tắc dữ liệu

- Client chỉ gửi câu trả lời và ID câu hỏi; không gửi điểm để server tin tưởng.
- API dành cho học sinh không trả đáp án trước khi nộp.
- Mỗi submission phải truy về được question version/assessment session.
- Assessment session hiện đã có vertical slice: server phát snapshot bất biến, DTO không lộ đáp án và submission một lần. Chạy `pnpm db:migrate` để áp dụng đủ migration trước khi bật tài khoản học sinh trên môi trường mới.
- Dữ liệu trẻ em, liên hệ phụ huynh và notification cần consent, retention và audit log trước production.

## Ownership

Source được lưu trong repository GitHub private thuộc tài khoản chủ dự án. Tài liệu audit/nghiên cứu nội bộ không nằm trong repository này. Trước khi phân phối thương mại, cần hoàn tất xác nhận quyền sử dụng các thành phần kế thừa và lập danh sách license của thư viện/assets bên thứ ba.

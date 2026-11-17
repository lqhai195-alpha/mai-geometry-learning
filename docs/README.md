# Tài liệu dự án

Đọc `../README.md` để cài đặt và chạy ứng dụng. Các tài liệu dưới đây có mục đích khác nhau; tài liệu có ngày trong tên là biên bản tại thời điểm ghi, không thay thế mã nguồn hoặc quy trình phát hành hiện hành.

## Vận hành

- [`PRODUCTION_RELEASE_CHECKLIST.md`](PRODUCTION_RELEASE_CHECKLIST.md): các bước kiểm thử, migration, triển khai và xác minh sau release.
- [`PAGES_PRODUCTION.md`](PAGES_PRODUCTION.md): địa chỉ công khai, service binding và kiểm tra định tuyến.
- [`PRODUCTION_TECHNICAL_HANDOFF.md`](PRODUCTION_TECHNICAL_HANDOFF.md): thành phần hạ tầng và nguyên tắc khôi phục.

## Kiến trúc và hợp đồng

- [`ARCHITECTURE.md`](ARCHITECTURE.md) và [`adr/`](adr/): ranh giới module và các quyết định kiến trúc.
- [`LESSON_VERTICAL_SLICE_CONTRACT.md`](LESSON_VERTICAL_SLICE_CONTRACT.md): cấu trúc bài học và phần dùng chung.
- [`MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md`](MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md): quản lý tài khoản, lớp và quyền truy cập.
- [`ASSESSMENT_EXAM_PRACTICE_ARCHITECTURE.md`](ASSESSMENT_EXAM_PRACTICE_ARCHITECTURE.md): luyện tập, kiểm tra và chấm điểm.
- [`PRACTICAL_PROJECT_ARCHITECTURE.md`](PRACTICAL_PROJECT_ARCHITECTURE.md): hoạt động thực hành, nộp bài và media riêng tư.

## Biên bản và kế hoạch

Các tệp `*_AUDIT_*.md`, `*_INTAKE_*.md`, `*_REVIEWED_*.md`, ma trận phản hồi và roadmap ghi nhận dữ liệu, quyết định hoặc kế hoạch của từng đợt. Kiểm tra ngày, commit và trạng thái hiện tại trước khi dùng các con số hoặc danh sách việc trong đó. Trạng thái duyệt nội dung dùng cho release được đọc từ `production-release-status.json`.

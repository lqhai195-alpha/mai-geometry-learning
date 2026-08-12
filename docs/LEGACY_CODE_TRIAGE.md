# Legacy Code Triage

**Status:** Active
**Updated:** 2026-08-13

Tài liệu này xác định phần nào của code kế thừa được dùng làm nguyên liệu cho sản phẩm mới. Đây không phải cam kết giữ toàn bộ hệ thống cũ và cũng không xác nhận nội dung đã đạt chuẩn sư phạm.

## Nguyên tắc

- Sản phẩm mới sở hữu domain, API, dữ liệu và UX riêng.
- Chỉ infrastructure adapter được phép đọc trực tiếp dữ liệu bài học cũ.
- Mỗi phần tái sử dụng cần contract, test và người chịu trách nhiệm review.
- Chưa xóa code cũ cho đến khi phần thay thế đạt feature parity cần thiết và có rollback.
- Quyền sử dụng code, nội dung, asset và thư viện bên thứ ba phải được xác nhận trước khi phân phối thương mại.

## Bảng phân loại

| Nhóm | Thành phần | Quyết định | Điều kiện trước khi dùng chính thức |
|---|---|---|---|
| Reuse | Geometry engine và model/spec thuần TypeScript | Giữ làm computational core tạm thời | Contract test cho từng hình; tách topology sư phạm khỏi mesh render |
| Reuse | 8 bài học lõi: hộp chữ nhật, lập phương, lăng trụ tam giác, chóp tam giác, chóp tứ giác, trụ, nón, cầu | Đưa qua curriculum adapter | Giáo viên duyệt thuật ngữ, công thức, ví dụ và cấp lớp |
| Reuse | Math answer/evaluation utilities | Giữ các hàm thuần đã có test | Không dùng để tin điểm từ client; server phải sở hữu grading |
| Reuse | Virtual experiments cho thể tích | Giữ nội dung/frame data | Review lời dẫn; viewer mới phải có fallback text và mobile/a11y |
| Rewrite | Identity, session, account lifecycle và RBAC | Viết theo domain mới | Session revoke, rate limit, CSRF/origin check, role/tenant tests |
| Rewrite | Assessment lifecycle | Viết mới | Blueprint 10 câu, question snapshot/version, server-side grading, attempt history |
| Rewrite | Classroom persistence và ownership | Tiếp tục module mới | Migration DB sạch, multi-teacher authorization E2E, archive/edit lifecycle |
| Rewrite | Dashboard và learning workflow | Tiếp tục UI mới | Learning state, resume, mastery/intervention data thật |
| Rewrite | Design system và lesson UX | Xây shell/token/component mới | Responsive 320px, keyboard flow, contrast và visual regression |
| Retire later | Các component studio trên 1.000 dòng | Giữ chỉ để so sánh trong giai đoạn chuyển đổi | Tách viewer contract, behavior tests và thay thế theo từng vertical slice |
| Retire later | Luồng Three.js/GeoGebra trùng nhau | Chưa xóa | Chọn một viewer strategy sau pilot và đo hiệu quả học tập |
| Retire later | Notification/admin/AI pathway cũ | Không nối vào core mới | Có quota, consent, audit, retry/dedup và owner rõ ràng |
| Quarantine | 26 shape còn lại và mọi slug legacy ngoài allowlist | Không đưa vào thư viện lõi | Content inventory, quyền sử dụng và review sư phạm riêng |
| Quarantine | Prompt, narration và nội dung AI chưa đánh giá | Không coi là kiến thức chính thức | Evaluation set theo lớp, provenance, report/feedback và human review |

## Vertical slice đang triển khai

```text
/learn + /api/curriculum/lessons
              |
              v
curriculum application/domain
              ^
              |
legacyCurriculumAdapter (allowlist 8 bài)
              |
              v
shape seed + geometry engine + virtual experiments
```

Definition of done cho slice này:

1. API không trả shape ngoài allowlist và slug cũ trả 404.
2. Preview chỉ cho GET; mutation vẫn trả 403.
3. UI desktop/mobile không tràn ngang, có focus state và reduced-motion.
4. Topology hiển thị theo kiến thức hình học, không lấy số segment của mesh 3D.
5. Tất cả nội dung có trạng thái chờ giáo viên duyệt.
6. Typecheck, unit/API test, production build và Cloudflare smoke test đều pass.

# Legacy Code Triage

**Status:** Active
**Updated:** 2026-08-16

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
| Reuse | 9 bài học lõi: hộp chữ nhật, lập phương, lăng trụ tam giác, lăng trụ tứ giác, chóp tam giác, chóp tứ giác, trụ, nón, cầu | Đưa qua curriculum adapter và tài liệu Khối 7–9 | Giáo viên duyệt thuật ngữ, công thức, ví dụ và cấp lớp |
| Reuse | Math answer/evaluation utilities | Giữ các hàm thuần đã có test | Không dùng để tin điểm từ client; server phải sở hữu grading |
| Reuse | Virtual experiments cho thể tích | Giữ nội dung/frame data | Review lời dẫn; viewer mới phải có fallback text và mobile/a11y |
| Rewrite | Identity, session, account lifecycle và RBAC | Viết theo domain mới | Session revoke, rate limit, CSRF/origin check, role/tenant tests |
| Rewrite | Assessment lifecycle | Viết mới | Blueprint 10 câu, question snapshot/version, server-side grading, attempt history |
| Rewrite | Teacher/account/classroom management journey | Dùng mã giáo viên cho ownership tài khoản; classroom là aggregate theo năm học, membership, assignment và kết quả | Theo MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md, migration rehearsal và RBAC contract tests |
| Rewrite | Student dashboard và learning workflow | Chỉ tập trung một hành trình học sinh | Learning state, resume, mastery và next-best-action dữ liệu thật |
| Rewrite | Design system và lesson UX | Xây shell/token/component mới | Responsive 320px, keyboard flow, contrast và visual regression |
| Retire later | Các component studio trên 1.000 dòng | Giữ chỉ để so sánh trong giai đoạn chuyển đổi | Tách viewer contract, behavior tests và thay thế theo từng vertical slice |
| Retire later | Luồng Three.js/GeoGebra trùng nhau | Chưa xóa | Chọn một viewer strategy sau pilot và đo hiệu quả học tập |
| Retire later | Notification/admin/AI pathway cũ | Không nối vào core mới | Có quota, consent, audit, retry/dedup và owner rõ ràng |
| Quarantine | Lớp 6, 26 shape ngoài allowlist và mọi slug legacy khác | Không đưa vào API/UI học sinh | Chỉ mở lại khi có quyết định phạm vi, content inventory và review sư phạm riêng |
| Reuse | Lăng trụ đứng tứ giác tổng quát của Khối 7 | Builder riêng, không gộp vào hình hộp chữ nhật | Giáo viên duyệt cách biểu diễn đáy tứ giác và ba ví dụ đầu tiên |
| Quarantine | Prompt, narration và nội dung AI chưa đánh giá | Không coi là kiến thức chính thức | Evaluation set theo lớp, provenance, report/feedback và human review |

## Vertical slice đang triển khai

```text
/learn + /api/curriculum/lessons
              |
              v
curriculum application/domain
              ^
              |
grade 7-9 profiles + legacyCurriculumAdapter (allowlist 9 bài)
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

## Quyết định UI/UX

- Không redesign toàn hệ thống khi backend contract còn thay đổi.
- Sau khi curriculum, progress/resume và assessment ổn định, lập kiến trúc UI/UX mới từ đầu cho một hành trình học sinh.
- Chỉ giữ công cụ tạo/dựng hình sau khi đánh giá: độ chính xác, mobile, accessibility, performance, khả năng thay viewer và chi phí bảo trì.
- Three.js/React Three Fiber, GeoGebra và các lựa chọn mới sẽ được so sánh bằng prototype + benchmark, không chọn vì code cũ đã có sẵn.
- Bắt buộc dùng quy trình Grill nội bộ cho Chị Mai để khảo sát, phản biện và tư vấn trước; chỉ triển khai UI/UX sau khi chủ dự án chốt kết luận. Quy trình này được ghi ở local `../LOCAL_AUDIT_GEO/GRILL_UI_UX_FOR_CHI_MAI.md`, không phải một skill dùng chung và không lấy nội dung từ Alpha Project.

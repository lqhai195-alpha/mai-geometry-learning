# Architecture Decision Record: Modular Product Foundation

**Status:** Active  
**Date:** 2026-08-12

## Context

Ứng dụng ban đầu tổ chức chủ yếu theo màn hình và technical folders. Cách này phù hợp demo nhanh nhưng khiến authentication, assessment, classroom và notification bị ghép trực tiếp vào route/component, khó kiểm thử và dễ lặp logic.

## Decision

Áp dụng modular monolith. Mỗi miền nghiệp vụ có thể chứa:

```text
modules/<domain>/
├── domain/          # Model và quy tắc thuần TypeScript
├── application/     # Use case điều phối domain
├── infrastructure/  # DB/provider implementation
└── presentation/    # DTO/view model khi thực sự cần
```

`src/app` chỉ làm transport adapter: parse request, gọi use case và chuyển kết quả thành response. `src/components` chỉ render và quản lý interaction state. Hai lớp này không được tự quyết định điểm, quyền sở hữu hoặc trạng thái nghiệp vụ quan trọng.

## Target modules

| Module | Trách nhiệm |
|---|---|
| `identity` | Account lifecycle, session, RBAC, guardian relationship |
| `classroom` | School/class membership, assignment, deadline, ownership |
| `curriculum` | Shape/lesson revision, publish, rollback, content provenance |
| `assessment` | Blueprint, question version, session, grading, remediation |
| `notification` | Outbox, consent, provider status, retry/dedup |
| `ai-tutor` | Prompt policy, quota, evaluation, cost/circuit breaker |

## Dependency rule

```text
presentation/app -> application -> domain
                            ^
                            |
                     infrastructure
```

Domain không import React, Next.js, Drizzle hoặc external provider SDK. Infrastructure có thể import domain contracts. Shared core chỉ chứa primitive thật sự dùng toàn hệ thống, không trở thành thư mục “misc”.

## Migration strategy

Code kế thừa là **nguồn di chuyển**, không phải kiến trúc đích. Không module mới nào được import trực tiếp shape seed, component studio lớn hoặc API cũ, ngoại trừ infrastructure adapter được chỉ định rõ.

```text
new page / API
      |
      v
curriculum application
      |
      v
clean curriculum domain <--- legacy curriculum adapter ---> legacy data/engine
```

Vertical slice đầu tiên gồm 9 bài học: hình hộp chữ nhật, lập phương, lăng trụ tam giác, lăng trụ đứng tứ giác, chóp tam giác, chóp tứ giác, trụ, nón và cầu. Trạng thái nội dung luôn là `needs-pedagogy-review` cho đến khi giáo viên duyệt.

Phạm vi sản phẩm hiện tại chỉ là **Khối 7–9** và chỉ có một hành trình sản phẩm dành cho học sinh. Classroom/teacher code cũ được giữ để tham khảo và migration dữ liệu nhưng không phải UX đích đang phát triển. Dữ liệu Lớp 6 được giữ trong legacy source để rollback, song bị loại khỏi API, cache và bộ lọc dành cho học sinh.

Tài liệu giáo viên cung cấp xác nhận 9 chủ đề: 4 chủ đề Khối 7, 2 chủ đề Khối 8 và 3 chủ đề Khối 9. “Lăng trụ đứng tứ giác” có builder riêng với đáy tứ giác lồi, diện tích đáy tính theo đa giác và không bị đánh đồng với hình hộp chữ nhật.

1. Đưa logic có rủi ro cao sang module trước: assessment grading và session security.
2. Đọc code/dữ liệu cũ qua anti-corruption adapter; không để schema cũ lan vào UI/API mới.
3. Giữ công cụ 3D cũ chạy độc lập trong giai đoạn so sánh, nhưng coi viewer là thành phần có thể thay thế.
4. Thêm test domain/contract trước khi chuyển thêm nội dung hoặc xóa code cũ.
5. Thiết kế migration dữ liệu classroom/question version trước khi mở pilot.
6. Chỉ retire code cũ sau khi vertical slice mới đạt đủ kiểm thử, review sư phạm và có đường rollback.
7. Chỉ bắt đầu kiến trúc UI/UX mới toàn diện sau khi curriculum, learning state và assessment contract ổn định; công cụ dựng hình được đánh giá lại theo contract thay vì giữ nguyên component cũ.

## Release boundaries

- `preview`: read-only curriculum, không user data, không mutation, không paid provider.

## Assessment session contract

Mỗi lượt đánh giá có một `assessment_sessions` riêng:

1. Student yêu cầu bắt đầu session bằng `shapeKey`, `source`, `blueprint` và assignment/remediation context cần thiết.
2. Server tự chọn câu hỏi, lưu snapshot đầy đủ bất biến và chỉ trả public DTO không có đáp án.
3. Với matching, public DTO trả riêng danh sách vế trái và các lựa chọn; không trả cặp đúng.
4. Submission chỉ nhận `sessionId`, answers và self-assessment; server kiểm owner, trạng thái, hạn dùng rồi chấm snapshot.
5. Đóng session và ghi submission trong cùng transaction. Unique index ngăn một session tạo hai submission.
6. Snapshot version 1 bảo đảm lịch sử vẫn chấm/giải thích được sau khi ngân hàng câu hỏi thay đổi.

Legacy submissions trước migration có thể chưa có `assessment_session_id`; các submission mới bắt buộc đi qua session API.

## Lesson-step và progress/resume contract

Mỗi `CoreLesson` có `revision` và một chuỗi bước ổn định, độc lập giao diện: `observe → identify → manipulate → predict → verify → explain → practice`. Bước `verify` dùng thí nghiệm của chính bài và chỉ tồn tại khi lesson có experiment.

`student_lesson_progress` lưu riêng tiến độ tự học (`context_key = self`) và bài được giao (`context_key = assignment:<id>`). Server kiểm lesson revision, assignment membership, step ID, thứ tự prefix và chỉ cho phép hoàn thành thêm tối đa một bước trong mỗi lần cập nhật; client không thể nhảy cóc hoặc xóa tiến độ đã lưu. Dashboard chỉ nhận resume DTO/href, không tự suy luận state.

## UI/UX mới và Canvas

UI mới chỉ có một hành trình học sinh. Không kế thừa layout studio cũ.

- `AmbientCanvas`: Canvas 2D trang trí, không semantic, không pointer, reduced-motion/static fallback.
- `GeometryViewerAdapter`: biên độc lập bao Three.js/R3F hiện tại hoặc renderer khác trong tương lai.
- `LessonPlayer`: render lesson step contract, không gọi trực tiếp API DB/assessment.
- `AssessmentPlayer`: chỉ nhận public question DTO; type frontend không có đáp án.
- UI build toàn diện bắt đầu sau khi progress/resume contract ổn định. Trước mọi triển khai UI/UX mới, bắt buộc chạy khảo sát/phản biện bằng `grill-with-docs`, trình kết luận và chốt với chủ dự án; nếu công cụ này chưa có trong phiên thì dừng tại gate. Prototype đầu tiên sau khi được duyệt là vertical slice `cube`.

Nghiên cứu chi tiết và quyết định UX được giữ local ngoài Git trong `LOCAL_AUDIT_GEO`.
- `production`: fail closed khi thiếu auth secret/DB; có monitoring, backup và privacy gate.
- Không deploy trực tiếp từ một thư mục còn liên kết remote của bên thứ ba.

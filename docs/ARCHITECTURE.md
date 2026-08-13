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

Vertical slice đầu tiên chỉ gồm 8 ứng viên bài học: hình hộp chữ nhật, lập phương, lăng trụ tam giác, chóp tam giác, chóp tứ giác, trụ, nón và cầu. Trạng thái nội dung luôn là `needs-pedagogy-review` cho đến khi giáo viên duyệt.

Phạm vi sản phẩm hiện tại chỉ là **Khối 7–9** và chỉ có một hành trình sản phẩm dành cho học sinh. Classroom/teacher code cũ được giữ để tham khảo và migration dữ liệu nhưng không phải UX đích đang phát triển. Dữ liệu Lớp 6 được giữ trong legacy source để rollback, song bị loại khỏi API, cache và bộ lọc dành cho học sinh.

Tài liệu giáo viên cung cấp xác nhận 9 chủ đề: 4 chủ đề Khối 7, 2 chủ đề Khối 8 và 3 chủ đề Khối 9. Chủ đề “lăng trụ đứng tứ giác” đang là curriculum gap vì engine hiện chỉ hỗ trợ trường hợp đáy chữ nhật; không được giả vờ coi hai khái niệm là hoàn toàn giống nhau.

1. Đưa logic có rủi ro cao sang module trước: assessment grading và session security.
2. Đọc code/dữ liệu cũ qua anti-corruption adapter; không để schema cũ lan vào UI/API mới.
3. Giữ công cụ 3D cũ chạy độc lập trong giai đoạn so sánh, nhưng coi viewer là thành phần có thể thay thế.
4. Thêm test domain/contract trước khi chuyển thêm nội dung hoặc xóa code cũ.
5. Thiết kế migration dữ liệu classroom/question version trước khi mở pilot.
6. Chỉ retire code cũ sau khi vertical slice mới đạt đủ kiểm thử, review sư phạm và có đường rollback.
7. Chỉ bắt đầu kiến trúc UI/UX mới toàn diện sau khi curriculum, learning state và assessment contract ổn định; công cụ dựng hình được đánh giá lại theo contract thay vì giữ nguyên component cũ.

## Release boundaries

- `preview`: read-only curriculum, không user data, không mutation, không paid provider.
- `production`: fail closed khi thiếu auth secret/DB; có monitoring, backup và privacy gate.
- Không deploy trực tiếp từ một thư mục còn liên kết remote của bên thứ ba.

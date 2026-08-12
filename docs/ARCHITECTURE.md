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

1. Đưa logic có rủi ro cao sang module trước: assessment grading và session security.
2. Giữ API/UI tương thích trong lúc di chuyển để tránh rewrite lớn.
3. Thêm test domain cho từng quy tắc trước khi xóa code cũ.
4. Thiết kế migration dữ liệu classroom/question version trước khi mở pilot.
5. Tách component lớn sau khi critical behavior đã có regression test.

## Release boundaries

- `preview`: read-only curriculum, không user data, không mutation, không paid provider.
- `production`: fail closed khi thiếu auth secret/DB; có monitoring, backup và privacy gate.
- Không deploy trực tiếp từ một thư mục còn liên kết remote của bên thứ ba.

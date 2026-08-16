# Kế hoạch migration, rollback và nghiệm thu không gian quản trị

**Trạng thái:** Production expand/backfill/dual-write/verify/read cutover đạt; legacy schema được giữ nguyên trong giai đoạn pilot
**Ngày khóa:** 2026-08-16
**Phụ thuộc:** docs/MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md
**Nguyên tắc:** Expand -> backfill -> dual-write -> verify -> cutover -> contract

Tài liệu này là runbook cho Giai đoạn 0. Chủ sở hữu đã chủ động miễn bước backup cho đợt chuyển đổi này vì toàn bộ dữ liệu hiện tại là dữ liệu kiểm thử; mapping legacy, rehearsal và verification vẫn là điều kiện bắt buộc.

## 1. Baseline được kiểm tra read-only

Tại thời điểm 2026-08-16, database đang cấu hình trong workspace có:

| Entity | Số lượng |
|---|---:|
| learning_users | 3 |
| teacher_profiles | 1 |
| student_profiles | 1 |
| classrooms | 1 |
| classroom_students | 1 |
| assignments | 0 |
| assessment_sessions | 3 |
| student_lesson_progress | 1 |
| student_submissions | 2 |

Hai submission hiện tại đều là lesson_practice và không có assignment. Lớp hiện tại là lớp nghiệm thu, chưa có grade_level hoặc academic_year. Số lượng nhỏ giúp migration đơn giản nhưng không cho phép tự suy luận khối/năm học.

Baseline chỉ là ảnh chụp để lập kế hoạch; preflight phải query lại ngay trước migration.

## 2. Quyết định backfill

### 2.1 Academic year

- Không suy luận academic year từ ngày hiện tại trong migration.
- Admin/operator cung cấp mapping rõ trước khi chạy.
- Tạo ít nhất một academic year; registration_open chỉ bật sau khi mapping và QA hoàn tất.
- Nếu một legacy classroom chưa rõ năm học, migration dừng và báo unresolved row.

### 2.2 Grade

- Không suy luận grade từ classroom name.
- Legacy classroom chưa rõ grade phải được operator map 7/8/9 hoặc archive trước cutover.
- Chỉ archived legacy row được phép grade_level null; planning/active/closed classroom bắt buộc 7/8/9.

### 2.3 Classroom owner history

- Mỗi legacy classroom tạo một ownership period:
  - teacher_id = classrooms.teacher_id cũ.
  - started_at = classrooms.created_at.
  - ended_at = null nếu classroom còn active.
  - change_reason = legacy_migration.
- Nếu teacher không active, classroom phải archive hoặc map owner mới bằng file quyết định.

### 2.4 Membership

- Mỗi classroom_students row tạo classroom_memberships row.
- joined_at lấy created_at cũ.
- academic_year_id lấy từ classroom mapping.
- status active nếu student, teacher và classroom đều active; nếu không thì ended.
- membership_source = legacy_migration.
- Nếu một student có nhiều legacy classroom cùng năm, migration không tự chọn; đưa vào conflict report.

### 2.5 Assessment attribution

Với legacy submission:

1. Nếu có assignment: lấy classroom và academic year từ assignment.
2. Nếu không có assignment và có đúng một membership hợp lệ tại thời điểm created_at: dùng membership đó.
3. Nếu membership được tạo sau submission hoặc có nhiều lựa chọn: classroom null.
4. teacher lấy từ assignment owner/history hoặc student_profiles.teacher_id tại thời điểm migrate.
5. attribution_source = legacy_inferred hoặc legacy_unknown; không ghi current_membership như dữ liệu mới.

Không sửa question snapshot, score hoặc created_at.

### 2.6 Progress

- Giữ student_lesson_progress làm current resume state.
- Không tạo giả step event từ completed_step_ids.
- Tạo tối đa một learning_activity_events row loại legacy_progress_snapshot cho mỗi progress row.
- Attribution dùng cùng quy tắc legacy inference và được đánh dấu legacy_inferred/legacy_unknown.

### 2.7 Assignment

- teacher_id cũ backfill sang created_by.
- lesson_revision và assessment_blueprint phải resolve từ curriculum registry.
- Nếu không resolve được revision, migration dừng; không dùng revision tùy ý.

## 3. File mapping vận hành

Trước migration cần một mapping artifact local, không chứa secret:

    {
      "academicYears": [
        {
          "label": "2026-2027",
          "startAt": 1786726800,
          "endAt": 1818262799,
          "registrationOpen": false
        }
      ],
      "classrooms": {
        "<legacy-classroom-id>": {
          "academicYear": "2026-2027",
          "teacherId": "<active-teacher-id-if-legacy-owner-is-invalid>",
          "gradeLevel": 7,
          "targetStatus": "archived"
        }
      },
      "studentTeacherOverrides": {
        "<student-id-with-invalid-teacher>": "<active-teacher-id>"
      },
      "assignmentRevisions": {}
    }

Mapping production không commit nếu chứa ID nội bộ nhạy cảm. Script phải validate schema, báo row thiếu và dừng trước khi write.

`teacherId` chỉ cần khi owner legacy không còn hợp lệ. `studentTeacherOverrides` bắt buộc cho profile trỏ nhầm admin, teacher inactive hoặc user không phải teacher. Các override phải trỏ tới teacher active có teacher code active; backfill dừng nếu không đạt.

## 3.1 Kết quả preflight và rehearsal 2026-08-16

Implementation local đã bổ sung:

- migration cộng dồn `drizzle/0016_management_workspace_expand.sql`;
- domain invariant D01-D11 và unit test;
- script `management:inspect`, `management:backfill`, `management:verify` và `management:rehearse`;
- mapping production nội bộ trong `.local-data/`, bị git ignore;
- rehearsal tự sao các bảng legacy cần thiết từ Turso sang SQLite local, chạy expand/backfill hai lần, verify và restore drill.

Baseline đọc lại trước rehearsal:

| Kiểm tra | Kết quả |
|---|---:|
| Migration production hiện có | 15 |
| learning_users | 3 |
| teacher_profiles / student_profiles | 1 / 1 |
| classrooms / classroom_students | 1 / 1 |
| assignments | 0 |
| assessment_sessions / student_submissions | 3 / 2 |
| student_lesson_progress | 1 |

Preflight phát hiện hai conflict legacy cùng nguồn: classroom QA và student profile QA đang trỏ tới admin thay vì teacher. Mapping rehearsal giải quyết rõ ràng bằng cách:

- gán owner/profile về teacher active hiện có;
- archive `Lớp nghiệm thu Hình lập phương`;
- kết thúc membership QA với `admin_correction`, để học sinh ở Unassigned;
- giữ attribution legacy cho 3 session, 2 submission và 1 progress snapshot.

Kết quả gate rehearsal:

| Gate | Kết quả |
|---|---|
| Backfill lần 2 không tăng row | Pass |
| V1-V7 | Pass, 0 violation |
| `PRAGMA foreign_key_check` | Pass, 0 violation |
| Restore database rồi chạy lại V1-V7 | Pass |
| Critical legacy API integration test sau migration 0016 | Pass |

Artifact rehearsal nằm trong `.local-data/management-rehearsal-*/` và không commit. Kết quả này chỉ cho phép chuyển sang production migration khi có cổng triển khai riêng; không đồng nghĩa production đã được thay đổi.

## 3.2 Kết quả production expand/backfill 2026-08-16

Chủ dự án xác nhận production hiện chỉ chứa dữ liệu test và chủ động bỏ bước backup cho lần expand này. Operator vẫn chạy preflight, mapping validation và verification sau ghi.

Database remote thực tế là Turso `mai-geometry-production`. Baseline remote không giống database test local:

| Entity | Trước backfill remote |
|---|---:|
| learning_users | 3 |
| teacher_profiles / student_profiles | 1 / 1 |
| classrooms / classroom_students | 0 / 0 |
| assignments | 0 |
| assessment_sessions / student_submissions | 3 / 2 |
| student_lesson_progress | 3 |

Vì remote không có classroom QA và không có conflict teacher, production mapping chỉ:

- tạo academic year `2026-2027` ở trạng thái active;
- giữ `registration_open = 0` cho đến khi registration V2 và ManagementShell sẵn sàng;
- backfill attribution cho 3 assessment session, 2 submission và 3 legacy progress snapshot;
- không archive/sửa classroom hoặc membership nào vì remote không có các row đó.

Kết quả production:

| Gate | Kết quả |
|---|---|
| Migration journal sau expand | 17 migration |
| Backfill production chạy lần 2 | Idempotent, audit update 0 và không tăng row |
| Preflight conflict sau backfill | 0 |
| V1-V7 | Pass, 0 violation |
| `PRAGMA foreign_key_check` | Pass, 0 violation |
| Production homepage | HTTP 200 |
| Production `/api/auth/me` khi chưa đăng nhập | HTTP 200, `user: null` |

Production hiện mới ở cuối Phase C. Chưa bật V2_WRITE, V2_READ hoặc V2_UI; app đang phát hành vẫn dùng luồng legacy tương thích.

## 4. Migration strategy

### Phase A - Preflight

1. Chụp database backup/export có timestamp.
2. Ghi checksum/count cho các bảng liên quan.
3. Kiểm tra foreign_keys, migration journal và schema version.
4. Query conflict:
   - student không có profile;
   - student profile trỏ teacher inactive/missing;
   - student ở nhiều teacher/lớp;
   - classroom owner không hợp lệ;
   - submission/progress không có student;
   - duplicate teacher code hoặc username.
5. Validate mapping artifact.
6. Chạy rehearsal trên database clone.

Gate A:

- Backup đọc được.
- Restore rehearsal thành công.
- Conflict report bằng 0 hoặc có resolution file.

### Phase B - Expand

Additive migration đã được cài đặt local trong migration 0016:

1. Tạo academic_years.
2. Tạo classroom_teacher_assignments.
3. Tạo classroom_memberships.
4. Thêm cột mới nullable vào classrooms, assignments, assessment_sessions, student_submissions và admin_audit_events.
5. Tạo learning_activity_events và classroom_reporting_snapshots.
6. Chưa drop/rename classroom_students.
7. Chưa đặt NOT NULL cho cột cần backfill.

Gate B:

- Migration chạy hai lần an toàn theo cơ chế journal.
- App hiện tại vẫn build/chạy với schema mở rộng.
- Không thay đổi count hoặc dữ liệu bảng cũ.

### Phase C - Backfill

1. Insert academic years từ mapping.
2. Backfill classroom fields và owner periods.
3. Copy legacy memberships.
4. Backfill assignment metadata.
5. Backfill session/submission attribution.
6. Tạo legacy progress snapshot events.
7. Backfill audit resource fields khi suy luận an toàn.

Mỗi bước:

- chạy theo batch;
- idempotent bằng deterministic key hoặc upsert có điều kiện;
- ghi số scanned/inserted/skipped/conflict;
- không swallow lỗi.

Gate C:

- Count membership mới khớp số row hợp lệ cũ.
- Không có hai active primary membership/student/year.
- current_teacher_id khớp owner period.
- Mọi active membership khớp student profile teacher.
- Mọi submission mới có attribution; legacy có source rõ.

### Phase D - Dual-write

Feature flags:

- MANAGEMENT_V2_WRITE: mutation cũ ghi cả model cũ và mới.
- MANAGEMENT_V2_READ: API mới đọc model mới.
- MANAGEMENT_V2_UI: mở route/shell mới.

Thứ tự:

1. Deploy code hiểu schema mới nhưng flags off.
2. Bật V2_WRITE cho admin QA.
3. So sánh dữ liệu cũ/mới sau create class, register, assign, move, archive.
4. Bật V2_READ cho admin QA.
5. Bật V2_UI sau contract tests và browser QA.

Nếu dual-write phần phụ thất bại, transaction phải rollback toàn mutation; không chấp nhận split-brain.

### Phase E - Cutover

1. Tạm khóa mutation quản trị trong maintenance window ngắn.
2. Chạy incremental backfill từ mốc cuối.
3. Chạy verification queries.
4. Bật V2_READ và V2_UI.
5. Mở lại mutation.
6. Theo dõi error, conflict và count trong 24-72 giờ.

### Phase F - Contract

Chỉ thực hiện ở release riêng sau pilot:

- Ngừng ghi classroom_students.
- Rename/archive bảng cũ theo migration strategy.
- Đặt NOT NULL/check constraint còn thiếu bằng table rebuild có rehearsal.
- Bỏ cột teacher_id cũ trên assignments sau khi mọi query dùng created_by/class owner.
- Không drop dữ liệu cũ trong cùng release cutover.

## 5. Rollback

### Trước cutover

- Tắt V2_WRITE/V2_READ/V2_UI.
- App cũ tiếp tục dùng bảng cũ.
- Giữ bảng mới để điều tra hoặc restore clone; không cần down migration.

### Sau cutover nhưng trước contract

1. Tắt V2_UI và V2_READ.
2. Tạm khóa mutation.
3. So sánh dual-write gap.
4. Nếu bảng cũ còn đầy đủ, quay lại read cũ.
5. Nếu có mutation chỉ tồn tại ở model mới, chạy reverse reconciliation đã rehearsal.

### Sau contract

- Rollback bằng restore database backup và deploy artifact trước migration.
- Vì có nguy cơ mất mutation mới, contract release bắt buộc maintenance window và backup ngay trước chạy.

Không viết down migration phá dữ liệu cho table rebuild phức tạp.

## 6. Verification queries bắt buộc

### V1. Một primary membership

Không có group student_id + academic_year_id với hơn một row active primary.

### V2. Owner nhất quán

Mọi classroom active/closed có đúng một ownership period active và cùng teacher.

### V3. Teacher nhất quán

Mọi active membership có classroom current teacher bằng student_profiles.teacher_id.

### V4. Account lifecycle

Không student archived nào có active membership.

### V5. Attribution

- Submission mới không có attribution_source legacy.
- Assignment submission luôn có classroom/academic year.
- Unassigned lesson practice cho phép classroom null nhưng teacher bắt buộc.

### V6. Audit

Mỗi lifecycle/transfer mutation có audit event và không chứa password/token/answers.

### V7. Metrics

Fixture report khớp exact expected values cho latest attempt, equal student weighting và coverage.

## 7. Test matrix

### 7.1 Domain/unit

| ID | Tình huống | Kỳ vọng |
|---|---|---|
| D01 | Bật registration cho năm thứ hai khi đã có một năm mở | Reject conflict |
| D02 | Student vào hai primary class cùng năm | Reject conflict |
| D03 | Membership year khác classroom year | Reject |
| D04 | Membership class owner khác student teacher | Reject |
| D05 | End membership thiếu reason | Reject |
| D06 | Restore membership ended | Reject; tạo row mới |
| D07 | Transfer class owner | Đóng/mở owner period đúng |
| D08 | Archive teacher còn resource | Yêu cầu bàn giao |
| D09 | Published assignment quay về draft | Reject |
| D10 | Latest-attempt average | Khớp metric contract |
| D11 | Permanent delete teacher đã có history | Reject; chỉ archive |

### 7.2 Registration/API

| ID | Tình huống | Kỳ vọng |
|---|---|---|
| R01 | Teacher code sai | 404/validation an toàn |
| R02 | Không có registration year | 503 REGISTRATION_YEAR_NOT_CONFIGURED |
| R03 | Teacher không có lớp mở | Đăng ký thành công, Unassigned |
| R04 | Có một/nhiều lớp mở nhưng thiếu classroomId | 422 CLASSROOM_REQUIRED |
| R05 | Chọn lớp teacher khác | 409 CLASSROOM_UNAVAILABLE |
| R06 | Lớp đóng giữa lookup và submit | 409, giữ form |
| R07 | Hai request cùng username | Một success, một 409 |
| R08 | Rate limit lookup/register | 429 với Retry-After |
| R09 | Public DTO | Không có teacher id/phone/join code/count |

### 7.3 Classroom/membership

| ID | Tình huống | Kỳ vọng |
|---|---|---|
| C01 | Teacher tạo lớp own | Success, owner period tạo cùng transaction |
| C02 | Admin tạo lớp | Bắt buộc owner teacher, created_by = admin |
| C03 | Duplicate normalized name trong teacher/year | 409 |
| C04 | Bulk assign Unassigned | Atomic theo student, kết quả rõ |
| C05 | Move class cùng teacher/year | End old + create new |
| C06 | Transfer student sang teacher mới, không lớp | Old ended, profile đổi, Unassigned |
| C07 | Transfer student sang lớp teacher mới | Profile + membership + audit atomic |
| C08 | Transfer whole class | Owner history + active students cập nhật |
| C09 | Archive student | Session khóa, membership ended, dữ liệu giữ |
| C10 | Restore student | Active + Unassigned hoặc membership mới |
| C11 | Archive/restore teacher | Không tự lấy lại resource |
| C12 | Close academic year | Class/assignment đóng, snapshot tạo |

### 7.4 Assignment/assessment

| ID | Tình huống | Kỳ vọng |
|---|---|---|
| A01 | Admin tạo assignment hỗ trợ | created_by admin, owner teacher quản lý |
| A02 | Student rời lớp sau khi session bắt đầu | Attribution cũ giữ nguyên |
| A03 | Assignment quá hạn | Không tạo session mới |
| A04 | Session hết hạn trước/sát due | Submit theo expires_at |
| A05 | Làm nhiều lượt | History đủ, headline lấy lượt mới |
| A06 | Teacher mới xem assignment cũ sau transfer | Có quyền theo class owner |

### 7.5 Reporting/deletion

| ID | Tình huống | Kỳ vọng |
|---|---|---|
| P01 | Student chuyển lớp | Report cũ dùng snapshot, report mới dùng lớp mới |
| P02 | Class chuyển teacher | Owner history và submission attribution không đổi |
| P03 | Purge student trong kỳ active | Person rows mất, coverage/current metric recompute |
| P04 | Purge student sau khi class closed | Closed aggregate snapshot không đổi |
| P05 | Audit sau purge | Không còn PII học sinh |
| P06 | Legacy unknown attribution | Không bị gán cưỡng ép vào lớp |

### 7.6 Authorization

Mỗi management endpoint có ít nhất:

- unauthenticated -> 401;
- student -> 403;
- admin -> allowed theo action;
- owner teacher -> allowed;
- non-owner teacher -> 404;
- archived actor/target -> state-specific reject.

### 7.7 UI/accessibility

- Desktop 1440, tablet 1024/768, mobile 390/320.
- Sidebar/drawer active state, keyboard, focus trap, Escape, return focus.
- Table -> mobile row không mất action.
- Loading/empty/zero/error/success/race conflict.
- Bộ lọc và trang được giữ khi mở chi tiết rồi quay lại.
- Reduced motion và chart text/table alternative.

## 8. Performance fixtures

Trước pilot cần seed tối thiểu:

- 20 teacher.
- 80 classroom qua hai academic year.
- 2.000 student.
- 4.000 membership history row.
- 10.000 progress row.
- 50.000 submission.
- 100.000 activity event.

Acceptance:

- List API p95 dưới 500 ms ở môi trường staging gần production.
- Overview p95 dưới 1.000 ms.
- Không query toàn bộ dataset về client.
- Không có N+1 theo teacher/class/student.
- Export, nếu có, chạy background hoặc stream, không chặn request thường.

## 9. Go/No-Go gates

### Go để code Phase 0

- Domain/data/API contract approved.
- Migration plan approved.
- Chưa cần UI mockup hoàn chỉnh.

### Go để cutover schema read

- Rehearsal/restore đạt.
- Backfill conflict = 0.
- Verification V1-V7 đạt.
- Dual-write comparison đạt.

### Go để mở ManagementShell

- RBAC contract tests đạt.
- Classroom/membership vertical slice đạt browser QA.
- Empty/error/loading/responsive đạt.

### Go production

- Full test matrix đạt.
- Backup/restore drill đạt.
- Privacy/deletion policy được đồng bộ vào điều khoản.
- Owner UAT cho admin và teacher đạt.
- Production release checklist cập nhật theo migration mới.

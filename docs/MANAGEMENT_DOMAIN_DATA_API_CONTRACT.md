# Hợp đồng domain, dữ liệu và API cho không gian quản trị

**Trạng thái:** Baseline production đã hoàn tất expand/backfill, dual-write, read cutover và UI theo vai trò; legacy contract tiếp tục được giữ trong giai đoạn pilot
**Ngày khóa:** 2026-08-16
**Phạm vi:** Academic year, classroom, membership, ownership, assignment, attribution, deletion, RBAC và API
**Tài liệu cha:** docs/MANAGEMENT_WORKSPACE_ARCHITECTURE.md
**ADR liên quan:** docs/adr/0002-role-based-management-workspace-and-first-class-classrooms.md và docs/adr/0003-historical-attribution-and-privacy-deletion.md
**Assessment mở rộng:** docs/ASSESSMENT_EXAM_PRACTICE_ARCHITECTURE.md

Tài liệu này chuyển kiến trúc sản phẩm thành hợp đồng có thể viết migration, domain test và API contract test. Khi có khác biệt, tài liệu này là nguồn chuẩn cho implementation; tài liệu cha vẫn là nguồn chuẩn về mục tiêu và UX.

## 1. Thuật ngữ

| Thuật ngữ | Nghĩa |
|---|---|
| Academic year | Năm học được admin tạo và điều khiển trạng thái |
| Registration year | Năm học duy nhất đang mở cho đăng ký tài khoản mới |
| Classroom owner | Giáo viên đang sở hữu và quản lý lớp tại thời điểm hiện tại |
| Ownership period | Một khoảng thời gian một giáo viên sở hữu lớp |
| Primary membership | Quan hệ lớp chính của học sinh trong một năm học |
| Unassigned | Học sinh có giáo viên phụ trách nhưng chưa có primary membership trong năm học đang đăng ký |
| Current authorization | Quyền được tính từ owner/membership/tài khoản hiện tại |
| Event-time attribution | Giáo viên, lớp và năm học được chụp tại thời điểm sự kiện xảy ra |
| Legacy inferred | Attribution được suy luận khi migrate dữ liệu cũ và không được coi là bằng chứng tuyệt đối |
| Assessment unit | Đơn vị ổn định dùng để chọn lượt mới nhất khi tính metric, ví dụ self_practice:cube hoặc classroom_exam:&lt;id&gt; |

## 2. Domain invariants

Mọi mutation phải bảo vệ các invariant sau trong transaction. UI không được tự quyết định hoặc thay thế kiểm tra server.

### I1. Năm học đăng ký

- Có tối đa một academic year có registration_open = 1.
- Chỉ academic year ở trạng thái planning hoặc active mới được mở đăng ký.
- Đóng năm học không tự xóa lớp, membership, bài giao hoặc kết quả.

### I2. Owner của lớp

- Mỗi classroom có đúng một owner hiện tại khi status là active hoặc closed.
- Owner hiện tại phải là teacher active và teacher code active khi tạo/kích hoạt lớp.
- Mỗi lần đổi owner đóng ownership period cũ và tạo period mới; không sửa lịch sử cũ.
- classrooms.current_teacher_id phải trùng ownership period chưa có ended_at.

### I3. Một lớp chính trong một năm học

- Mỗi student có tối đa một membership active + primary trong cùng academic_year.
- Membership phải có academic_year trùng với classroom.
- Membership active chỉ thuộc academic year planning/active và classroom active.
- Student có membership active phải có student_profiles.teacher_id trùng current owner của classroom.
- Student unassigned không có primary membership active trong registration year nhưng vẫn có teacher_id hợp lệ.

### I4. Tài khoản và membership

- Student archived không có membership active.
- Teacher archived không sở hữu classroom active/closed và không còn student profile trỏ đến mình.
- Restore student chỉ kích hoạt tài khoản; membership mới phải được tạo rõ ràng, không mở lại history row cũ.
- Restore teacher chỉ kích hoạt tài khoản và teacher code; không tự động lấy lại lớp hoặc học sinh đã bàn giao.

### I5. Membership history

- Membership chỉ chuyển active -> ended.
- ended row là bất biến, trừ metadata sửa lỗi bằng migration có audit.
- Học sinh quay lại cùng lớp tạo membership row mới.
- end_reason bắt buộc khi kết thúc membership.

### I6. Assignment

- Assignment luôn thuộc một classroom và một content revision đã phát hành.
- created_by bất biến và lưu đúng actor thực tế.
- Quyền quản lý assignment hiện tại lấy theo classroom owner hoặc admin, không lấy theo created_by.
- Assignment chỉ được published khi classroom và academic year đều active.
- Assignment published/closed có session hoặc submission không được hard delete.

### I7. Assessment attribution

- Attribution được chụp khi assessment session bắt đầu và được copy nguyên sang submission khi nộp.
- Chuyển lớp/chuyển giáo viên giữa lúc bắt đầu và nộp không sửa attribution của session.
- classroom_id_at_start có thể null khi học sinh unassigned và làm lesson practice tự học.
- Assignment session bắt buộc có classroom và academic year từ assignment/classroom.

### I8. Progress attribution

- student_lesson_progress là current state để resume, không phải nguồn lịch sử lớp.
- Báo cáo lịch sử dùng learning_activity_events có event-time attribution.
- Legacy progress chỉ tạo legacy_progress_snapshot; không giả lập các step event chưa từng được ghi.

### I9. Authorization và reporting

- Authorization luôn dùng current state.
- Reporting lịch sử dùng event-time snapshot hoặc closed reporting snapshot.
- Historical membership không tự tạo quyền xem dữ liệu.

### I10. Xóa dữ liệu

- Archive giữ nguyên dữ liệu trong cửa sổ khôi phục 30 ngày.
- Permanent deletion xóa dữ liệu nhận diện và dữ liệu học tập cấp cá nhân; đây là ngoại lệ có chủ đích đối với mục tiêu giữ lịch sử.
- Báo cáo lớp đã đóng dùng aggregate snapshot không chứa hàng học sinh nên không thay đổi sau permanent deletion.
- Báo cáo kỳ đang mở được phép thay đổi sau permanent deletion và phải ghi chú độ phủ hiện tại.

### I11. Audit

- Mọi create/update/transfer/archive/restore/purge quan trọng ghi actor_id, resource_type, resource_id, action và metadata tối thiểu.
- Audit không lưu mật khẩu, token, câu trả lời chi tiết hoặc PII đã bị purge.
- Sau permanent deletion, metadata audit không giữ username, họ tên, điện thoại hoặc email của học sinh.

### I12. Idempotency và concurrency

- Register, bulk assign, move class, transfer owner, archive và purge phải chống bấm lặp.
- Unique index là lớp bảo vệ cuối cùng; transaction phải trả conflict rõ thay vì tự động ghi đè.
- Mọi danh sách mutation trả kết quả từng item khi bulk operation có lỗi một phần.

### I13. Tự luyện và bài kiểm tra

- Self-practice luôn có đúng 10 câu, không có deadline sư phạm và cho phép nhiều lượt.
- Classroom exam là entity riêng với assignment; luôn thuộc một classroom, một definition version bất biến và một cửa sổ thời gian do server kiểm soát.
- Question snapshot là nguồn chấm điểm. Public DTO không có đáp án trước khi result policy cho phép.
- Autosave draft không phải submission và không được tính vào báo cáo điểm.
- Không tham gia, hết giờ không có đáp án, điểm 0 và attempt bị hủy là bốn trạng thái khác nhau.
- Mọi submission có assessment_unit_key và attribution snapshot do server tạo.

## 3. State machines

### 3.1 Academic year

    planning -> active -> closed -> archived
        |          |
        +----------+ registration_open có thể bật/tắt

- planning: tạo lớp nháp, chưa có hoạt động học chính thức.
- active: học và giao bài bình thường.
- closed: read-only, tạo reporting snapshot, không mở registration.
- archived: ẩn khỏi mặc định, chỉ xem qua bộ lọc lịch sử.
- Chỉ admin đổi trạng thái năm học.
- Không chuyển ngược closed -> active trong MVP; sửa nhầm cần admin migration/audit.

### 3.2 Classroom

    planning -> active -> closed -> archived
        |          |         |
        +----------+---------+ archive

- planning: chưa hiện với học sinh, chưa giao bài.
- active: có thể enrollment_open, xếp học sinh và giao bài.
- closed: read-only; giữ owner, membership, assignment và kết quả lịch sử.
- archived: ẩn khỏi danh sách mặc định.
- Chỉ classroom active thuộc registration year và enrollment_open = 1 mới hiện ở form đăng ký.
- Chỉ classroom planning chưa từng có membership/assignment/session mới được hard delete.
- Restore archived trả về trạng thái trước archive nếu còn hợp lệ; nếu academic year đã closed thì classroom chỉ được restore về closed. Không tự mở enrollment.

### 3.3 Membership

    active -> ended

end_reason:

- moved_class
- transferred_teacher
- student_archived
- classroom_closed
- academic_year_rollover
- admin_correction
- privacy_deletion

ended membership không restore. Khi cần quay lại lớp, tạo row mới với joined_at mới.

### 3.4 Student account

    active -> archived -> permanently_deleted
              |
              +-> active

- Archive đóng membership active trong cùng transaction.
- Restore đưa học sinh vào Unassigned của registration year.
- Nếu người quản lý chọn lớp khi restore, tạo membership mới sau khi tài khoản active.

### 3.5 Teacher account

    active -> archived -> permanently_deleted_if_unused
              |
              +-> active

- Trước archive phải bàn giao toàn bộ classroom active/closed và student, gồm cả Unassigned.
- Restore không hoàn tác bàn giao.
- Teacher tạo nhầm và chưa từng có student, classroom ownership, assignment hoặc learning resource có thể permanent delete sau archive/xác nhận mạnh.
- Teacher đã có lịch sử nghiệp vụ chỉ archive, không hard delete trong MVP.

### 3.6 Assignment

    draft -> published -> closed -> archived
                 |          |
                 +----------+ reopen khi classroom/year còn active

- Draft chưa hiện với học sinh và có thể xóa nếu chưa tạo session.
- Published cho phép bắt đầu lượt làm trước due_at.
- Mỗi học sinh được làm nhiều lượt khi assignment còn published; headline dùng lượt mới nhất.
- Session hết hạn tại min(thời hạn session chuẩn, due_at) nếu due_at tồn tại.
- Closed không tạo session mới; session còn hợp lệ vẫn nộp được trước expires_at.
- Archived chỉ ẩn khỏi luồng thường ngày.

## 4. Target schema

Tên cột dưới đây là contract logic. Drizzle có thể dùng camelCase trong TypeScript nhưng migration phải dùng snake_case tương ứng.

### 4.1 academic_years

| Cột | Kiểu/ràng buộc |
|---|---|
| id | text UUID, primary key |
| label | text unique, ví dụ 2026-2027 |
| start_at | integer unix seconds |
| end_at | integer unix seconds |
| status | planning, active, closed, archived |
| registration_open | integer boolean, default 0 |
| created_by | FK learning_users, restrict |
| created_at, updated_at, closed_at | timestamps |

Indexes:

- unique label.
- partial unique singleton cho registration_open = 1.
- index status + start_at.

### 4.2 classrooms

| Cột | Kiểu/ràng buộc |
|---|---|
| id | text UUID, primary key |
| academic_year_id | FK academic_years, restrict |
| current_teacher_id | FK learning_users, restrict |
| name | text |
| normalized_name | text |
| grade_level | integer check 7, 8, 9; chỉ nullable cho archived legacy row |
| status | planning, active, closed, archived |
| enrollment_open | integer boolean |
| previous_status | nullable; dùng khi restore archive |
| legacy_join_code | nullable; không dùng trong MVP UI/API |
| created_by | FK learning_users, restrict |
| created_at, updated_at, closed_at, archived_at | timestamps |

Indexes:

- partial unique current_teacher_id + academic_year_id + normalized_name khi status khác archived.
- index academic_year_id + status.
- index current_teacher_id + status.
- index academic_year_id + enrollment_open + status cho public lookup.

### 4.3 classroom_teacher_assignments

| Cột | Kiểu/ràng buộc |
|---|---|
| id | text UUID, primary key |
| classroom_id | FK classrooms, restrict |
| teacher_id | FK learning_users, restrict |
| started_at | timestamp |
| ended_at | nullable timestamp |
| change_reason | text |
| changed_by | FK learning_users, restrict |

Indexes:

- partial unique classroom_id khi ended_at is null.
- index teacher_id + started_at.

### 4.4 classroom_memberships

Thay thế vai trò của classroom_students. Bảng cũ được giữ trong giai đoạn expand/migrate và chỉ bỏ ở release contract sau.

| Cột | Kiểu/ràng buộc |
|---|---|
| id | text UUID, primary key |
| classroom_id | FK classrooms, restrict |
| student_id | FK learning_users, cascade khi privacy purge |
| academic_year_id | FK academic_years, restrict |
| is_primary | integer boolean, default 1 |
| status | active hoặc ended |
| joined_at | timestamp |
| ended_at | nullable timestamp |
| end_reason | nullable khi active, bắt buộc khi ended |
| membership_source | enum logic |
| added_by | nullable FK learning_users, set null |
| created_at, updated_at | timestamps |

membership_source:

- self_registration
- teacher_assignment
- admin_assignment
- transfer
- academic_year_rollover
- restore_assignment
- legacy_migration

Indexes:

- partial unique student_id + academic_year_id khi status = active và is_primary = 1.
- partial unique classroom_id + student_id khi status = active.
- index classroom_id + status.
- index student_id + joined_at.

Application validation bắt buộc kiểm academic_year_id của membership trùng classroom vì SQLite index không thể tham chiếu bảng khác.

### 4.5 student_profiles

Giữ teacher_id là owner hiện tại của tài khoản.

Indexes/rules bổ sung:

- teacher_id phải là teacher active cho mutation tạo/chuyển/restore.
- Khi có active primary membership, teacher_id phải trùng classrooms.current_teacher_id.
- Không thêm grade_level vào profile; grade hiện tại lấy từ membership/classroom. Unassigned có grade null cho đến khi được xếp lớp.

### 4.6 assignments

| Cột | Kiểu/ràng buộc |
|---|---|
| id | text UUID, primary key |
| classroom_id | FK classrooms, restrict |
| created_by | FK learning_users, restrict; bất biến |
| title, instructions | text |
| lesson_key | text |
| lesson_revision | integer |
| assessment_blueprint | text/version |
| due_at | nullable timestamp |
| status | draft, published, closed, archived |
| created_at, updated_at, published_at, closed_at, archived_at | timestamps |

- Cột teacher_id cũ được backfill sang created_by.
- Authorization lấy classrooms.current_teacher_id hoặc admin.
- Không cascade delete assignment khi archive/delete classroom; classroom đã dùng không hard delete.

### 4.7 assessment_sessions

Bổ sung:

- teacher_id_at_start: bắt buộc.
- classroom_id_at_start: nullable cho self-study unassigned.
- academic_year_id_at_start: bắt buộc khi hệ thống có registration year; nullable chỉ cho legacy.
- attribution_source: assignment, current_membership, unassigned, legacy_inferred.

Attribution được resolve một lần khi tạo session. Submission không query membership hiện tại để tính lại.

### 4.8 student_submissions

Bổ sung:

- teacher_id_at_submission.
- classroom_id_at_submission, nullable.
- academic_year_id_at_submission, nullable cho legacy.
- attribution_source.

Submission copy các trường trên từ assessment session. Không cho client gửi các snapshot này.

### 4.9 learning_activity_events

| Cột | Kiểu/ràng buộc |
|---|---|
| id | text UUID, primary key |
| student_id | FK learning_users, cascade khi privacy purge |
| event_type | enum logic |
| lesson_key, step_id, assignment_id, assessment_session_id | nullable context |
| teacher_id_at_event | text snapshot |
| classroom_id_at_event | nullable text snapshot |
| academic_year_id_at_event | nullable text snapshot |
| attribution_source | text |
| dedupe_key | nullable text unique |
| occurred_at | timestamp |

event_type tối thiểu:

- authenticated_app_open
- lesson_opened
- lesson_step_completed
- assessment_started
- assessment_submitted
- legacy_progress_snapshot

authenticated_app_open chỉ ghi tối đa một event cho mỗi học sinh trong cửa sổ 30 phút. Không ghi heartbeat, click, pointer hoặc scroll.

### 4.10 classroom_reporting_snapshots

Tạo khi classroom/năm học đóng để giữ aggregate không định danh:

- classroom_id, academic_year_id, teacher_id_at_close.
- metric_version.
- active_member_count, learner_with_data_count.
- submission_count, student_average_sum, student_average_count, score_distribution.
- progress_sum, progress_count, completion_count.
- generated_at.

student_average_sum/count được tính từ latest unit average của từng học sinh tại thời điểm đóng lớp, không phải tổng tất cả submission. Không lưu student_id, username, câu trả lời hoặc weak topic cấp cá nhân. Snapshot chỉ dùng cho báo cáo kỳ đã đóng.

### 4.11 admin_audit_events

Bổ sung:

- resource_type.
- resource_id.
- request_id hoặc idempotency_key khi có.
- metadata vẫn là JSON nhưng phải qua sanitizer.

target_user_id tiếp tục nullable cho thao tác tài khoản. Audit query theo resource_type + resource_id thay vì phụ thuộc hoàn toàn target user.

## 5. Chính sách xóa và lưu giữ

Tài khoản active tạo nhầm được xóa ngay nếu chưa có hoạt động hoặc dữ liệu cần giữ, sau khi nhập đúng username. Admin được xóa học sinh và giáo viên; giáo viên chỉ được xóa học sinh đang phụ trách. Server kiểm tra lại quyền và dữ liệu trong transaction. Nếu có dữ liệu cần giữ, giao diện nêu lý do và mở thao tác lưu trữ riêng; không tự đổi yêu cầu xóa thành lưu trữ.

### 5.1 Archive 30 ngày

- Khóa đăng nhập bằng password_version.
- Giữ hồ sơ, tiến độ, submission và history để restore.
- Đóng active membership với end_reason tương ứng.

### 5.2 Permanent deletion học sinh

Trong một transaction hoặc workflow có checkpoint:

1. Kiểm tra tài khoản archived đủ 30 ngày và xác nhận mạnh.
2. Ghi audit đã sanitize; không ghi username/họ tên vào metadata.
3. Xóa answers, self-assessment, weak topics và assessment session cá nhân.
4. Xóa student progress, activity event, submission cá nhân, membership và student profile.
5. Xóa learning user.
6. Giữ classroom_reporting_snapshots đã đóng vì không chứa student row.
7. Dashboard kỳ đang mở recompute và có thể thay đổi độ phủ.

Không tạo anonymous stable student id và không giữ hàng submission có thể liên kết ngược đến một trẻ.

### 5.3 Teacher và classroom

- Teacher chưa có học sinh đang phụ trách, lớp, bài giao hoặc lịch sử nghiệp vụ có thể xóa ngay khi tài khoản còn active; audit deletion được giữ với target null và metadata không có PII.
- Teacher đã có lịch sử nghiệp vụ chỉ archive, không permanent delete trong MVP.
- Classroom đã có membership, assignment, session hoặc snapshot chỉ closed/archive, không hard delete.
- Chỉ planning classroom chưa từng được dùng mới hard delete.

### 5.4 Retention

- Person-level activity events: tối đa 12 tháng hoặc ngắn hơn theo chính sách được duyệt.
- Daily operational aggregate: tối đa 24 tháng.
- Admin/security audit: tối thiểu 24 tháng, nhưng PII đã purge phải được sanitize.
- Closed classroom reporting snapshot: giữ theo thời hạn hồ sơ học tập được chủ dự án phê duyệt; mặc định kỹ thuật 24 tháng cho đến khi có chính sách khác.

## 6. RBAC chính xác

### 6.1 Quy ước lỗi

- 401: chưa đăng nhập hoặc session không hợp lệ.
- 403: vai trò không được phép thực hiện loại hành động đó.
- 404: resource không tồn tại hoặc tồn tại nhưng nằm ngoài ownership scope của teacher.
- 409: trạng thái hiện tại xung đột, race condition hoặc duplicate invariant.
- 422: dữ liệu đúng định dạng nhưng thiếu điều kiện nghiệp vụ, ví dụ bắt buộc chọn lớp.
- 429: vượt rate limit.

Không trả thông tin cho phép teacher suy ra resource của giáo viên khác.

### 6.2 Admin

- Xem toàn hệ thống.
- Tạo/sửa lớp cho một teacher active được chọn; admin không trở thành owner.
- Tạo/sửa assignment trong chế độ hỗ trợ; created_by vẫn là admin, quyền quản lý sau đó thuộc classroom owner.
- Chuyển student, chuyển classroom owner, archive/restore/purge theo policy.
- Permanent delete teacher chỉ khi unused-policy đạt; teacher đã vận hành chỉ archive.
- Xem global audit.

### 6.3 Teacher

- Xem và quản lý classroom do mình đang sở hữu.
- Tạo học sinh thuộc mình quản lý; xem, sửa hồ sơ cơ bản, reset mật khẩu, archive/restore hoặc xóa ngay student chưa có dữ liệu cần giữ khi student_profiles.teacher_id trùng mình.
- Xếp/chuyển lớp trong phạm vi các lớp mình sở hữu và học sinh mình quản lý.
- Tạo/quản lý assignment của lớp mình sở hữu, kể cả assignment do admin tạo hỗ trợ.
- Chỉ xem resource history của lớp/học sinh mình đang quản lý; không có global audit menu.
- Không chuyển teacher owner, không purge student, không quản lý teacher khác.

### 6.4 Student

- Đăng ký bằng teacher code và conditional classroom selection.
- Xem profile, lớp hiện tại, giáo viên phụ trách và learning record của mình.
- Không truy cập management route/API.

## 7. API contract

### 7.1 Public registration

#### POST /api/auth/enrollment-options

Request:

    { "teacherCode": "3272" }

Response chỉ gồm:

    {
      "teacher": { "displayName": "Thầy Quang Hải" },
      "academicYear": { "id": "...", "label": "2026-2027" },
      "classrooms": [
        { "id": "...", "name": "8A", "gradeLevel": 8 }
      ]
    }

- Không trả teacher user id, phone, join code, sĩ số hoặc student data.
- Nếu không có registration year, trả 503 với code REGISTRATION_YEAR_NOT_CONFIGURED.
- Nếu teacher code hợp lệ nhưng không có lớp mở, classrooms là mảng rỗng.
- Rate limit theo client key và teacher code; response có cache private ngắn, không public CDN cache.

#### POST /api/auth/register

Bổ sung classroomId nullable.

Server:

1. Resolve teacher code active.
2. Resolve registration year.
3. Query eligible classrooms của teacher.
4. Nếu eligible count > 0 và classroomId thiếu: 422 CLASSROOM_REQUIRED.
5. Nếu classroomId có nhưng không thuộc eligible set: 409 CLASSROOM_UNAVAILABLE.
6. Tạo user + student profile + membership trong một transaction.
7. Nếu eligible count = 0 và classroomId null: tạo Unassigned.

Không tin teacher id, grade hoặc academic year do client gửi.

### 7.2 Academic year

| Method/path | Admin | Teacher | Ghi chú |
|---|---:|---:|---|
| GET /api/management/academic-years | Có | Read-only | Teacher chỉ cần danh sách phục vụ bộ lọc |
| POST /api/management/academic-years | Có | Không | Tạo planning year |
| PATCH /api/management/academic-years/[id] | Có | Không | State transition và registration_open |

### 7.3 Classroom

| Method/path | Admin | Teacher | Ghi chú |
|---|---:|---:|---|
| GET /api/management/classrooms | Tất cả | Own scope | Server pagination/filter |
| POST /api/management/classrooms | Chọn owner | Tạo own | Không tạo owner admin |
| GET /api/management/classrooms/[id] | Tất cả | Own scope | Non-owner trả 404 |
| PATCH /api/management/classrooms/[id] | Tất cả | Own scope | Không đổi owner bằng PATCH thường |
| POST /api/management/classrooms/[id]/close | Tất cả | Own scope | Đóng assignment và snapshot |
| POST /api/management/classrooms/[id]/archive | Tất cả | Own scope | enrollment_open tự tắt |
| POST /api/management/classrooms/[id]/restore | Tất cả | Own scope | Không tự mở enrollment |
| POST /api/management/classrooms/[id]/transfer-owner | Có | Không | Chuyển lớp và active students |

### 7.4 Membership

| Method/path | Admin | Teacher | Ghi chú |
|---|---:|---:|---|
| GET /api/management/classrooms/[id]/students | Tất cả | Own scope | active/history filter |
| POST /api/management/classrooms/[id]/memberships/bulk | Tất cả | Own scope | Assign Unassigned |
| POST /api/management/students/[id]/move-class | Tất cả | Own scope | Chỉ trong cùng teacher |
| POST /api/management/students/[id]/transfer-teacher | Có | Không | Lớp đích hoặc Unassigned |

Bulk mutation dùng Idempotency-Key và trả succeeded/failed theo từng student.

### 7.5 Teacher/student lifecycle

- Admin create/update/reset/archive/restore teacher; permanent delete chỉ teacher chưa từng được sử dụng.
- Admin tạo student cho teacher active; teacher tạo student thuộc chính mình. Admin và owner teacher update/reset/archive/restore student.
- Chỉ admin permanent delete student.
- Restore teacher không trả lại lớp/học sinh.
- Restore student mặc định Unassigned; classroomId tùy chọn được validate như membership mới.

### 7.6 Assignment/results/activity

- Assignment mutation authorize bằng classroom current owner.
- Results endpoint luôn yêu cầu academicYearId và hỗ trợ classroomId/teacherId/lessonKey/source.
- Current report dùng current rows; historical closed report dùng reporting snapshot và event attribution.
- Activity endpoint chỉ admin; teacher nhận activity summary của own scope trong overview/results, không truy cập raw global events.
- Self-practice và classroom exam API/state machine dùng contract tại `docs/ASSESSMENT_EXAM_PRACTICE_ARCHITECTURE.md`; classroom exam không được nhét vào assignment chỉ bằng các cột nullable.
- `GET /api/management/exams` trả exam summary theo phạm vi: admin xem toàn hệ thống, teacher chỉ xem classroom có `current_teacher_id` trùng session. Response gồm `classroomId`, `classroomName`, `gradeLevel`, lịch thi, trạng thái hiệu lực, `participantCount`, `submissionCount` và `averageScore10`.
- Student summary DTO phải tách `averageScore10/completedQuizCount` của luyện tập khỏi `examAverageScore10/completedExamCount` của kiểm tra. Không dùng một average chung cho hai ngữ cảnh.
- `GET /api/management/overview` trả thêm danh sách lớp đúng ownership scope và `deployedExamCount`; chỉ số này không tính exam có trạng thái `cancelled` hoặc `archived`.
- Mỗi classroom trong overview kèm `currentTeacherId` để client admin lọc theo chuỗi `giáo viên -> lớp` mà không suy luận owner từ cột legacy.
- `GET /api/dashboard` của học sinh đọc primary membership active trong current academic year; owner lớp hiện tại là nguồn liên hệ giáo viên, còn `student_profiles.teacher_id` chỉ là fallback khi học sinh đang ở nhóm Unassigned.
- Recent submission trên dashboard học sinh loại `remediation` và `classroom_exam`; hai nhóm này có màn hình và metric riêng, không được trộn vào lịch sử luyện tập.
- `GET /api/management/students/[id]` trả hồ sơ, learning record và `examAttempts` đã authorize để workspace quản lý hiển thị năm tab hồ sơ mà không phải tải dữ liệu ngoài ownership scope.

### 7.7 Student learning analytics

`GET /api/management/student-learning-analytics`

- Query `view=topic|practice`.
- `classroomId=all|unassigned|uuid`; mặc định `all`.
- Với `view=topic`, `lessonKey` bắt buộc và phải thuộc danh sách chín bài học chuẩn.
- Với `view=practice`, `lessonKey` là bộ lọc tùy chọn; bỏ trống để tổng hợp tất cả hình khối.
- Admin nhận học sinh toàn hệ thống theo bộ lọc; teacher chỉ nhận học sinh có `student_profiles.teacher_id` trùng session và lớp thuộc own scope.
- Mỗi row trả `teacherId` để client admin lọc giáo viên mà không suy luận từ classroom; trường này không mở rộng phạm vi dữ liệu đã authorize.
- `topic` trả mỗi học sinh một hàng gồm progress của lesson đã chọn, latest valid `lesson_practice`, tổng số lượt `lesson_practice` và thời điểm hoạt động gần nhất.
- `practice` chỉ tổng hợp `self_practice`: tổng số lượt, lượt gần nhất và điểm tốt nhất. Không tính `lesson_practice`, `classroom_exam` hoặc `remediation`.
- Resource ngoài scope phải trả 404; vai trò không được phép trả 403.

`GET /api/management/students/[id]/practice-history`

- Chỉ admin hoặc giáo viên đang phụ trách học sinh được đọc.
- Trả toàn bộ submission `self_practice` hợp lệ theo thứ tự mới nhất trước, gồm hình khối, điểm, tổng số câu và thời điểm nộp.
- Không trả answers hoặc expected answer trong API lịch sử tổng hợp.

`POST /api/management/students/[id]/move-class`

- UI gửi `classroomId` của lớp đích; server kiểm tra lớp active và cùng giáo viên phụ trách với học sinh.
- Mutation đóng primary membership cũ, tạo primary membership mới, đồng bộ bảng legacy trong transaction và ghi audit event.
- Đây là chuyển lớp trong cùng teacher; chuyển giáo viên dùng endpoint/wizard riêng.

## 8. Metric contract bổ sung

- Latest attempt identity dùng assessment_unit_key: assignment id, teacher exercise id, lesson practice + lesson key, self-practice + lesson key hoặc classroom exam id.
- Remediation không tạo thêm một headline unit; hiển thị riêng.
- Classroom exam không trộn vào điểm luyện tập trung bình; báo cáo thành nhóm kiểm tra riêng.
- Student average: trung bình latest unit scores.
- Classroom average: trung bình student averages, mỗi student có trọng số bằng nhau.
- Coverage luôn trả numerator và denominator.
- Deleted student không xuất hiện trong person-level report.
- Closed classroom headline lấy snapshot; current classroom recompute.
- Visit là authenticated_app_open mới sau ít nhất 30 phút kể từ app-open trước của cùng student.

## 9. Implementation order

1. Viết domain types, state transition và invariant tests không phụ thuộc DB.
2. Tạo additive migration và repository mới.
3. Backfill + verification.
4. Dual-write các mutation hiện có sang membership/attribution mới.
5. Chuyển API đọc sang contract mới.
6. Xây ManagementShell và từng vertical slice.
7. Chỉ contract/drop bảng cũ trong release riêng sau pilot.

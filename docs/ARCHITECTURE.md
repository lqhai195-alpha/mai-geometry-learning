# Architecture Decision Record: Modular Product Foundation

**Status:** Active foundation; Management V2 dual-write, read cutover and role-based workspace are active in production
**Date:** 2026-08-12
**Last updated:** 2026-08-17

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
| `classroom` | Class lifecycle, academic year, membership history, assignment, deadline, ownership |
| `curriculum` | Shape/lesson revision, publish, rollback, content provenance |
| `assessment` | Blueprint, question version, session, grading, remediation |
| `practical-project` | Guided/creative activity, submission state, two-attempt media retention, private comments, redo feedback |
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

Phạm vi curriculum hiện gồm 9 bài học: hình hộp chữ nhật, lập phương, lăng trụ tam giác, lăng trụ đứng tứ giác, chóp tam giác, chóp tứ giác, trụ, nón và cầu. Trạng thái nội dung luôn là `needs-pedagogy-review` cho đến khi giáo viên duyệt.

Release status và curriculum provenance phải dùng cùng một nguồn sự thật. Runtime
hiện còn một số record mang nhãn `needs-pedagogy-review` dù release checklist đã
ghi duyệt; đây là hạng mục cleanup bắt buộc trước khi publish practical content,
không được tự suy luận “đã duyệt” từ việc route đang chạy production.

Phạm vi chương trình học hiện tại chỉ là **Khối 7–9** và có một hành trình học dành cho học sinh. Teacher code và classroom là các khái niệm nghiệp vụ chính thức của không gian quản trị: mã giáo viên gắn học sinh với giáo viên phụ trách; classroom tổ chức học sinh theo lớp, khối và năm học để theo dõi kết quả. Baseline Management V2 hiện đã chạy production với dual-write, membership theo năm học, phân quyền admin/teacher và workspace quản lý theo vai trò; bảng legacy vẫn được giữ trong giai đoạn pilot để đối soát và rollback. Dữ liệu Lớp 6 được giữ trong legacy source để rollback, song bị loại khỏi API, cache và bộ lọc dành cho học sinh.

Tài liệu giáo viên cung cấp xác nhận 9 chủ đề: 4 chủ đề Khối 7, 2 chủ đề Khối 8 và 3 chủ đề Khối 9. “Lăng trụ đứng tứ giác” có builder riêng với đáy tứ giác lồi, diện tích đáy tính theo đa giác và không bị đánh đồng với hình hộp chữ nhật.

Ba bài thuộc họ lăng trụ và bài chóp tam giác đều dùng chung `PolyhedronLessonPlayer`. Nội dung đặc thù được khai báo bằng `PolyhedronLessonProfile`; narration hình học, narration công thức, ví dụ và ngân hàng câu hỏi vẫn tách riêng theo bài. Các tên export `PrismLessonPlayer` và `PyramidLessonPlayer` chỉ là lớp tương thích mỏng, không được tạo thêm player sao chép theo từng hình.

Viewer phân biệt topology của khối với hình học phụ trợ. Với hình chóp tam giác đều, A/B/C/S và 6 cạnh AB/BC/AC/SA/SB/SC là topology; O/H và SO/SH được đưa vào `specialPoints`/`auxiliaryEdges`. Quy tắc này ngăn UI, narration và assessment đếm nhầm hình chóp thành 6 đỉnh, 8 cạnh. Thí nghiệm thể tích của họ hình chóp dùng profile `one-third-comparison`; thí nghiệm xếp lớp của lăng trụ dùng `layer-fill`.

Các ngân hàng câu hỏi đã biên soạn được đăng ký một lần tại `lessonAssessmentRegistry`. API tạo assessment session và chế độ preview/admin cùng gọi registry này, nhờ đó bản xem thử không được phép rơi về bộ câu hỏi sinh tự động khi bài đã có kho 10 câu chuẩn.

1. Đưa logic có rủi ro cao sang module trước: assessment grading và session security.
2. Đọc code/dữ liệu cũ qua anti-corruption adapter; không để schema cũ lan vào UI/API mới.
3. Giữ công cụ 3D cũ chạy độc lập trong giai đoạn so sánh, nhưng coi viewer là thành phần có thể thay thế.
4. Thêm test domain/contract trước khi chuyển thêm nội dung hoặc xóa code cũ.
5. Thiết kế migration dữ liệu classroom/question version trước khi mở pilot.
6. Chỉ retire code cũ sau khi vertical slice mới đạt đủ kiểm thử, review sư phạm và có đường rollback.
7. Chỉ bắt đầu kiến trúc UI/UX mới toàn diện sau khi curriculum, learning state và assessment contract ổn định; công cụ dựng hình được đánh giá lại theo contract thay vì giữ nguyên component cũ.

## Release boundaries

- `preview`: read-only curriculum, không user data, không mutation, không paid provider.

## Account ownership and management

Sản phẩm dùng chung một hệ thống đăng nhập cho ba vai trò `admin`, `teacher`
và `student`, nhưng không dùng chung application shell. Hành trình học dùng
`StudentShell`; admin/teacher dùng `ManagementShell` và navigation theo vai trò.
Route `/management` đã chuyển sang `ManagementShell`. `LearningAdminDashboard`
vẫn còn là component lớn cần tiếp tục tách theo feature, nhưng không còn được
render bên trong `StudentShell`.

Mỗi giáo viên có một `teacher_profiles.teacher_code` duy nhất. Mã chỉ dùng để
resolve giáo viên đang hoạt động khi học sinh đăng ký; quan hệ sở hữu được lưu
bằng `student_profiles.teacher_id`, không lưu bằng chuỗi mã. Vì vậy việc đổi mã
trong tương lai không làm thay đổi quyền sở hữu học sinh cũ.

Học sinh đăng ký bằng họ tên, tên đăng nhập duy nhất, mã giáo viên và mật khẩu
nhập hai lần. Sau khi mã giáo viên hợp lệ, hệ thống trả các classroom active đang
mở nhận học sinh của giáo viên đó. Nếu có lớp, học sinh bắt buộc chọn một lớp và
membership được tạo cùng tài khoản; nếu chưa có lớp, đăng ký vẫn thành công và
học sinh vào nhóm “Chưa xếp lớp”. Quan hệ `student_profiles.teacher_id` vẫn là
nguồn xác định giáo viên quản lý tài khoản và server phải kiểm lớp được chọn thuộc
đúng giáo viên. Classroom là aggregate cấp một phục vụ tổ chức lớp, bài giao và
báo cáo; trong MVP, mỗi học sinh có tối đa một lớp chính đang hoạt động trong một
năm học. Admin xem toàn bộ dữ liệu và tạo tài khoản giáo viên; teacher
chỉ được đọc kết quả hoặc reset mật khẩu cho student có `teacher_id` trùng với
session hiện tại. Reset luôn tạo mật khẩu tạm, tăng `password_version`, bắt buộc
đổi ở lần đăng nhập kế tiếp và ghi audit event.

Vòng đời tài khoản dùng `active → archived → permanently deleted` thay vì xóa
cứng ngay. Archive tăng `password_version`, khóa phiên hiện tại và giữ nguyên
tiến trình/kết quả. Giáo viên chỉ archive/restore học sinh có `teacher_id` của
mình; admin có thể chuyển học sinh, chuyển nguyên lớp, quản lý vòng đời giáo viên
và xóa vĩnh viễn học sinh sau cửa sổ khôi phục 30 ngày.

Kiến trúc đích không xóa classroom membership khi chuyển lớp, chuyển giáo viên
hoặc archive. Membership lưu vòng đời active/ended bằng
`joined_at/ended_at/end_reason`; submission lưu
snapshot teacher/class/năm học tại thời điểm nộp. Chuyển ownership chạy trong
transaction và ghi owner cũ, owner mới, lớp nguồn/lớp đích vào audit metadata.
Mọi truy vấn hiện tại dành cho giáo viên vẫn phải kiểm
`student_profiles.teacher_id`, ownership classroom và trạng thái tài khoản;
membership lịch sử đơn lẻ không tạo quyền truy cập.

Đặc tả route, quyền, metric, dữ liệu và rollout của kiến trúc đã duyệt nằm tại
`docs/MANAGEMENT_WORKSPACE_ARCHITECTURE.md`. ADR tương ứng là
`docs/adr/0002-role-based-management-workspace-and-first-class-classrooms.md`.
Hợp đồng implementation nằm tại
`docs/MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md`; migration/rollback/test gate tại
`docs/MANAGEMENT_MIGRATION_ACCEPTANCE_PLAN.md`. Chính sách attribution và
privacy deletion được ghi ở
`docs/adr/0003-historical-attribution-and-privacy-deletion.md`.

Kiến trúc đánh giá mở rộng cho trang `Luyện tập` tự do và `Vào thi` theo lớp nằm
tại `docs/ASSESSMENT_EXAM_PRACTICE_ARCHITECTURE.md`. Hai luồng dùng chung
Assessment Engine hiện có nhưng tách rõ mục đích, thời gian, số lượt và chính
sách công bố kết quả; bài kiểm tra chính thức không bị gộp vào assignment học tập.

Kiến trúc hai phần `Xếp khối cơ bản` và `Thử thách sáng tạo`, submission media
riêng tư và review của giáo viên nằm tại
`docs/PRACTICAL_PROJECT_ARCHITECTURE.md`. Quyết định bảy phần học và R2 được ghi
tại `docs/adr/0004-seven-part-practical-projects-and-private-r2-media.md`.

Academic year là entity có trạng thái riêng. Active primary membership mang
academic-year key để Turso bảo vệ invariant một lớp chính/năm. Classroom owner
được lưu theo ownership period; assignment tách immutable creator khỏi current
class owner. Assessment attribution được chụp khi session bắt đầu; progress lịch
sử dùng activity event thay vì current resume row.

Archive giữ person-level data trong cửa sổ khôi phục. Permanent deletion học sinh
xóa dữ liệu cấp cá nhân; closed classroom report chỉ giữ aggregate snapshot không
có student row. Vì vậy privacy purge là ngoại lệ có chủ đích đối với nguyên tắc
giữ lịch sử cấp cá nhân.

## Assessment session contract

Mỗi lượt đánh giá có một `assessment_sessions` riêng:

1. Student yêu cầu bắt đầu session bằng `shapeKey`, `source`, `blueprint` và assignment/remediation context cần thiết.
2. Server tự chọn câu hỏi, lưu snapshot đầy đủ bất biến và chỉ trả public DTO không có đáp án.
3. Với matching, public DTO trả riêng danh sách vế trái và các lựa chọn; không trả cặp đúng.
4. Submission chỉ nhận `sessionId`, answers và self-assessment; server kiểm owner, trạng thái, hạn dùng rồi chấm snapshot.
5. Đóng session và ghi submission trong cùng transaction. Unique index ngăn một session tạo hai submission.
6. Snapshot version 1 bảo đảm lịch sử vẫn chấm/giải thích được sau khi ngân hàng câu hỏi thay đổi.

Legacy submissions trước migration có thể chưa có `assessment_session_id`; các submission mới bắt buộc đi qua session API.

Contract mở rộng giữ cùng nguyên tắc snapshot/chấm điểm nhưng bổ sung hai source
`self_practice` và `classroom_exam`, autosave draft, deadline theo ngữ cảnh và
`assessment_unit_key` phục vụ báo cáo. Self-practice không có deadline sư phạm;
classroom exam dùng thời gian server, tự nộp và result release policy. Chi tiết
schema, API, state machine và test gate nằm tại
`docs/ASSESSMENT_EXAM_PRACTICE_ARCHITECTURE.md`.

## Lesson-step và progress/resume contract

Mỗi `CoreLesson` có `revision` và internal step IDs ổn định như `observe`,
`identify`, `manipulate`, `predict`, `verify`, `explain`. Bước `verify` dùng thí
nghiệm của chính bài và chỉ tồn tại khi lesson có experiment. Internal steps được
map vào information architecture bảy phần, không dùng trực tiếp để suy ra phần
trăm UI:

```text
Khám phá -> Hình thành công thức -> Ghi nhớ công thức -> Ví dụ -> Luyện tập -> Xếp khối cơ bản -> Thử thách sáng tạo
```

Phần 1-5 là `knowledge progress`. Phần 6-7 là hướng dẫn thực hành tự tham khảo,
không có nút đánh dấu hoàn thành và không tạo phần trăm theo từng thao tác.
`student_lesson_progress` lưu current resume state kiến thức cho tự học
(`context_key = self`) và bài được giao (`context_key = assignment:<id>`).
Trạng thái phần thực hành chỉ được suy ra từ `practical_submissions`: chưa nộp,
đang tải, đã nộp hoặc cần làm lại. Server kiểm activity version, assignment
membership và quyền sở hữu; dashboard nhận DTO/href từ server, không tự suy luận
state.

Admin/teacher preview được mở cả bảy phần nhưng không gọi API lưu progress,
assessment result, practical submission hoặc comment. Hợp đồng chi tiết nằm tại
`docs/LESSON_VERTICAL_SLICE_CONTRACT.md`.

## UI/UX mới và Canvas

UI học tập mới chỉ có một hành trình học sinh và không kế thừa layout studio cũ.
Không gian quản trị là sản phẩm hỗ trợ riêng cho admin/teacher, dùng shell và
information architecture riêng; không tạo thêm một “hành trình giáo viên” bên
trong Lesson Player.

- `AmbientCanvas`: Canvas 2D trang trí, không semantic, không pointer, reduced-motion/static fallback.
- `GeometryViewerAdapter`: biên độc lập bao Three.js/R3F hiện tại hoặc renderer khác trong tương lai.
- `LessonPlayer`: render lesson step contract, không gọi trực tiếp API DB/assessment.
- `AssessmentPlayer`: chỉ nhận public question DTO; type frontend không có đáp án.
- `PracticalProjectPlayer`: render activity snapshot, local interaction/upload state; không tự quyết định quyền hoặc review state.
- `MediaStorage`: application port cho upload intent, verify, signed read và delete; adapter MVP dùng private Cloudflare R2.
- UI build toàn diện bắt đầu sau khi progress/resume contract ổn định. Trước mọi triển khai UI/UX mới, bắt buộc chạy quy trình Grill nội bộ (research → evidence → phương án → product-owner decision → ADR); quy trình và decision log riêng của Chị Mai nằm local tại `../LOCAL_AUDIT_GEO/GRILL_UI_UX_FOR_CHI_MAI.md` và `../LOCAL_AUDIT_GEO/UI_UX_DECISION_LOG.md`. Không coi đây là một Codex skill dùng chung hay copy tài liệu từ Alpha Project. Prototype đầu tiên sau khi được duyệt là vertical slice `cube`.

Vertical slice `cube` là mốc UI học lý thuyết. Vertical slice đầu tiên cho kiến
trúc thực hành/media mới là `rectangular_prism`; chỉ mở rộng sau khi product owner
và giáo viên duyệt cả nội dung, an toàn, media flow và trải nghiệm thiết bị.

Nghiên cứu chi tiết và quyết định UX được giữ local ngoài Git trong `LOCAL_AUDIT_GEO`.
- `production`: fail closed khi thiếu auth secret/DB; có monitoring, backup và privacy gate.
- Practical media ở production phải fail closed khi thiếu R2 binding/credential;
  bucket private, browser upload trực tiếp bằng URL ký ngắn hạn và Worker không
  proxy file body.
- Không deploy trực tiếp từ một thư mục còn liên kết remote của bên thứ ba.

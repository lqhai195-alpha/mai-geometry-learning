# Kế hoạch cập nhật toàn diện tiếp theo

> Dự án: MAI Geometry Learning
> Ngày lập kế hoạch: 2026-08-26
> Trạng thái tài liệu: `planning-baseline`
> Phạm vi: mã nguồn, dữ liệu, nội dung bài giảng, bài tập, hình minh họa, kiểm thử và điều kiện phát hành của chính dự án này.

## 1. Mục đích

Tài liệu này là kế hoạch triển khai sau đợt đọc tài liệu, kiểm tra hệ thống local, đối chiếu nội dung các tệp DOCX và rà soát code. Nó trả lời bốn câu hỏi:

1. Cần sửa gì và vì sao.
2. Sửa theo thứ tự nào để không phá dữ liệu hoặc tiến độ học.
3. Mỗi thay đổi nằm ở đâu trong code, API, database và nội dung.
4. Bằng chứng nào bắt buộc phải có trước khi một hạng mục được coi là hoàn thành.

Đây không phải là tuyên bố rằng các hạng mục bên dưới đã hoàn tất. Chỉ dùng bốn trạng thái theo dõi:

- `not-started`: chưa bắt đầu hoặc chưa có bằng chứng mới sau thay đổi.
- `in-progress`: đang triển khai, chưa qua đủ gate.
- `blocked`: có điều kiện chặn cụ thể và đã ghi rõ.
- `verified`: đã có bằng chứng đúng loại, gắn với commit/revision/schema cụ thể.

Không dùng từ “xong” hoặc “đạt” nếu thiếu bằng chứng có thể tái lập.

## 2. Bộ tài liệu đi kèm

- [Ma trận nghiệm thu 42 mục](./FEEDBACK_42_ACCEPTANCE_MATRIX.md): chuyển toàn bộ yêu cầu trong `NHUNG LOI CAN SUA TRANG WEB.docx` thành điều kiện kiểm thử.
- [Ma trận hiệu chỉnh nội dung 9 bài](./LESSON_CONTENT_CORRECTION_MATRIX.md): công thức, mô hình, hình khai triển, ví dụ, bài tập và âm thanh cho từng hình.
- [Lesson vertical slice contract hiện hành](./LESSON_VERTICAL_SLICE_CONTRACT.md): tài liệu cần được thay thế bằng quyết định kiến trúc mới ở Giai đoạn 0 nếu có xung đột.
- [Practical project architecture hiện hành](./PRACTICAL_PROJECT_ARCHITECTURE.md): dùng để lập migration, không mặc nhiên coi là chuẩn nghiệm thu mới.
- [Assessment architecture](./ASSESSMENT_EXAM_PRACTICE_ARCHITECTURE.md), [question-bank architecture](./QUESTION_BANK_1800_ARCHITECTURE.md) và [release checklist](./PRODUCTION_RELEASE_CHECKLIST.md): các hợp đồng liên quan cần cập nhật đồng bộ.

## 3. Nguồn yêu cầu và thứ tự ưu tiên

### 3.1. Nguồn đầu vào

Kế hoạch đã đối chiếu các tệp sau trong thư mục `feedback/`:

- `NHUNG LOI CAN SUA TRANG WEB.docx` và toàn bộ ảnh chú thích bên trong.
- `HÌNH HỘP CHỮ NHẬT.docx`.
- `HÌNH LẬP PHƯƠNG (7 mục).docx`.
- `HÌNH LĂNG TRỤ ĐỨNG TAM GIÁC.docx`.
- `LĂNG TRỤ ĐỨNG TỨ GIÁC - BẢN MỚI TÔ VÀNG (1).docx`.
- `HÌNH CHÓP TAM GIÁC ĐỀU.docx`.
- `HÌNH CHÓP TỨ GIÁC ĐỀU.docx`.
- `HÌNH TRỤ.docx`.
- `HINH NON.docx`.
- `HINH CAU.docx`.

Ngoài DOCX, kế hoạch còn dựa trên kết quả chạy local, build production, test suite, dữ liệu seed/audit, luồng API, UI của học sinh/giáo viên/quản trị và mô hình 3D của cả 9 bài.

### 3.2. Quy tắc giải quyết xung đột

Ưu tiên theo thứ tự:

1. Tính đúng toán học, an toàn dữ liệu, phân quyền và quyền riêng tư.
2. Yêu cầu cụ thể trong DOCX và ảnh chú thích.
3. Hợp đồng kiến trúc mới được chấp thuận và có migration.
4. Tài liệu kiến trúc hiện hành.
5. Hành vi hiện tại của code.

Không sửa âm thầm tài liệu cũ để che xung đột. Giai đoạn 0 phải tạo ADR mới ghi rõ hợp đồng nào bị thay thế, cách tương thích dữ liệu cũ và thời điểm bỏ compatibility adapter.

## 4. Baseline đã quan sát

Baseline này chỉ mô tả trạng thái tại thời điểm audit; mọi số liệu phát hành sau này phải ghi kèm commit, schema version, content revision, ngày chạy và đường dẫn artifact.

| Hạng mục | Kết quả baseline | Ý nghĩa |
|---|---:|---|
| Bài học | 9 bài × 7 vị trí điều hướng đã được mở | Route tồn tại, chưa chứng minh nội dung/hình học đúng hết |
| Khu vực người dùng | Public, học sinh, giáo viên, quản trị và Management V2 đã được kiểm tra | Có thể truy cập bằng tài khoản test local |
| Production build | 72/72 trang tĩnh tạo thành công | Build được, không thay thế E2E hoặc semantic review |
| Production smoke | 9 lesson pages, 9 practical APIs, 6 management sections trả phản hồi hợp lệ | Không tái hiện lỗi HMR của dev server |
| TypeScript | Qua kiểm tra kiểu | Chưa có ESLint thực và chưa bao phủ toàn bộ `.test.tsx` |
| Vitest | 85/91 file và 386/389 test qua | Sáu suite gặp lỗi dọn SQLite `EBUSY` trên Windows |
| Dev server nhiều tab | Có lỗi Next/HMR JSON/client manifest không ổn định khi mở khoảng 17 tab | Phải test song song trên production server, không dùng dev HMR làm release gate |
| PWA manifest | Chưa đăng nhập nhận `307`; đã đăng nhập nhận `200` | Middleware đang chặn tài nguyên public |
| Database local | Database gốc đã được khôi phục byte-for-byte; mutation test chỉ nằm ở DB audit | Tiếp tục tách DB audit khỏi DB làm việc |
| Question bank | 1.800 câu; 200 câu/hình | Số lượng đạt cấu trúc nhưng chất lượng ngữ nghĩa chưa được chứng minh |
| Nguồn câu hỏi | 1.631 câu gắn nhãn AI-curated; chỉ 43 câu có `sourcePage` | Provenance và review sư phạm chưa đủ để phát hành |
| Độ khó | 720 dễ, 720 trung bình, 360 khó | Tương ứng tỷ lệ 4/4/2 nếu đề có 10 câu |
| Loại câu | 1.350 lựa chọn, 450 điền/lựa chọn khuyết | Cần grading theo kiểu dữ liệu, không chuẩn hóa chuỗi mù |
| Asset câu hỏi | 730 tham chiếu, 248 asset duy nhất và đều tồn tại | Tồn tại file không chứng minh hình đúng hoặc có bản quyền phù hợp |

## 5. Kiến trúc trải nghiệm đích cho bài học

### 5.1. Bảy mục hiển thị chuẩn

| STT | Khóa canonical đề xuất | Nhãn hiển thị | Vai trò | Mốc tiến độ nội bộ |
|---:|---|---|---|---|
| 1 | `explore` | Khám phá các yếu tố cơ bản | Tương tác trực tiếp với đỉnh, cạnh, mặt, đường chéo/đường cao phù hợp | `explore` |
| 2 | `formula-discovery` | Hình thành công thức | Hoạt cảnh/hình khai triển dẫn dắt công thức theo từng bước | `formula-discovery` |
| 3 | `formula-memory` | Ghi nhớ công thức | Tóm tắt công thức, ký hiệu, đơn vị và thuyết minh chuẩn | `formula-memory` |
| 4 | `examples-practice` | Ví dụ minh họa – Luyện tập | Hai tab ngang hàng: `examples` và `practice` | `examples-reviewed`, `practice-submitted` |
| 5 | `basic-build` | Thực hành tạo hình khối cơ bản | Hướng dẫn tạo mô hình cơ bản, tự kiểm tra; chỉ đọc | Không tạo mốc nộp bài |
| 6 | `real-product` | Thực hành tạo sản phẩm thực tế | Hướng dẫn dự án thực tế, ảnh từng bước; chỉ đọc | Chuẩn bị sản phẩm |
| 7 | `student-products` | Sản phẩm sáng tạo của học sinh | Không gian riêng để học sinh tải lên, xem và quản lý bài của chính mình | Gắn với dự án ở mục 6 |

### 5.2. Quy tắc tương thích

- URL/state cũ `examples` và `practice` được ánh xạ vào mục 4, giữ đúng tab con.
- Mốc tiến độ vẫn là 5 mốc; không tạo tiến độ giả cho mục chỉ đọc.
- Nội dung `creative-build` cũ được tách rõ thành hướng dẫn `real-product` và workspace `student-products`.
- Không tạo bài nộp mới cho `basic_build`. Bài cũ được giữ nguyên, chỉ đọc và có nhãn legacy cho đến khi có kế hoạch lưu trữ.
- API phải từ chối submission mới nếu activity không phải dự án thực tế hợp lệ.
- Mục 7 chỉ hiển thị bài của học sinh hiện tại. Không có gallery công khai chứa media trẻ em.
- Nếu cần ví dụ sản phẩm, chỉ dùng nội dung giáo viên tuyển chọn, đã ẩn danh và có bằng chứng đồng ý phù hợp.
- Mọi thay đổi contract/nội dung phải tăng `CORE_LESSON_REVISION`; progress cũ được chuyển đổi qua adapter có test.

## 6. Tiêu chuẩn chất lượng không được thỏa hiệp

### 6.1. Toán học và sư phạm

- Công thức, ký hiệu, thuật ngữ, đơn vị, mô hình, hình khai triển, lời giải và audio phải khớp nhau.
- Mỗi ví dụ có mô hình riêng, tham số của mô hình trùng dữ kiện và lời giải.
- Không dùng công thức trước khi bài đã hình thành công thức đó.
- Không dùng ảnh minh họa sai hình hoặc sao chép hình hộp thành hình lập phương.
- Mọi nội dung phải qua hai lượt: kiểm tra toán học và kiểm tra sư phạm.

### 6.2. Hình 3D và hình minh họa

- Camera auto-fit dựa trên bounding box, aspect ratio và khoảng trống nhãn; không dùng một khoảng đệm cố định cho mọi hình.
- Cạnh thấy dùng nét liền; cạnh khuất dùng nét đứt và thay đổi đúng khi xoay. Với hình cong chỉ biểu diễn cung khuất/đường phụ có ý nghĩa, không tạo “cạnh” giả.
- Nhãn có anchor theo loại hình, không chồng lấn, không xuyên mặt, không che ký hiệu quan trọng.
- Đường chéo, đường cao, bán kính và đường sinh mặc định tắt, chỉ bật khi bước học yêu cầu hoặc người dùng chọn.
- Có tóm tắt hình học bằng DOM cho screen reader và fallback SVG/DOM khi WebGL không dùng được.
- Hình nguồn trong DOCX là đặc tả để đối chiếu, không phải asset production. Hình production phải được dựng lại bằng SVG/DOM/Three.js/KaTeX, có provenance và alt text.

### 6.3. UI, responsive và accessibility

- Không tràn ngang toàn trang ở 375, 768, 1024 và 1440 px; 320 px là kiểm tra an toàn overflow; 390 và 820 px là smoke bổ sung.
- Nội dung chính và mô hình đại diện xuất hiện trong viewport đầu trên desktop hợp lý.
- Body text mobile tối thiểu 16 px; vùng chạm tối thiểu 44×44 px, khoảng cách đủ tránh bấm nhầm.
- Tương phản chữ thường tối thiểu 4.5:1; trạng thái không chỉ phụ thuộc màu sắc.
- Focus ring nhìn thấy rõ, thứ tự tab theo thứ tự thị giác, tab dùng đúng ARIA, icon-only control có accessible name.
- Motion 150–300 ms khi cần và tuân thủ `prefers-reduced-motion`; không dùng animation làm chặn thao tác.
- Trạng thái loading, empty, error, retry và success phải rõ, không làm nhảy layout.

### 6.4. Bảo mật, dữ liệu và quyền riêng tư

- Mọi bài tập giáo viên phải scope theo giáo viên/lớp/assignment, không chỉ theo `shapeKey`.
- Không log số điện thoại, nội dung SMS, token, invite secret hoặc dữ liệu học sinh.
- Xóa vĩnh viễn học sinh phải có outbox cho object storage; không mất `objectKey` khi xóa DB.
- Invite giáo viên có entropy cao, expiry, max uses, scope và chỉ lưu hash.
- Không báo “đã gửi” khi notification provider chưa cấu hình hoặc gửi thất bại.
- Production readiness phải fail closed nếu backup/restore chưa được xác minh.

## 7. Danh mục vấn đề ưu tiên

### P0 — Chặn thay đổi nội dung diện rộng và chặn phát hành

| ID | Vấn đề | Khu vực code chính | Rủi ro nếu chưa sửa |
|---|---|---|---|
| P0-01 | Bài tập giáo viên có thể lọt chéo tenant | `src/app/api/teacher/exercises/route.ts`, `questionRepository.ts`, assessment session route/domain | Học sinh thấy/chạy dữ liệu giáo viên khác |
| P0-02 | Chuẩn hóa đáp án toán gây false positive/negative | `src/lib/geo-ai/practice/mathAnswer.ts`, `grading.ts` | `314` có thể bị coi như `3.14`; biểu thức bị ghép sai |
| P0-03 | Bài archived còn vào remediation | `src/app/api/exercises/remediation/route.ts` | Học sinh nhận câu đã thu hồi |
| P0-04 | Purge học sinh làm mồ côi media R2 | management student delete route, schema, media storage | Rò dữ liệu và chi phí lưu trữ |
| P0-05 | SMS giả success và log PII | `src/services/notification.ts`, submission route | Báo sai trạng thái, lộ thông tin |
| P0-06 | Mã giáo viên 4 chữ số dễ dò | auth teacher-code/register routes, `studentAccount.ts` | Brute force, enumeration |
| P0-07 | Gate release không bắt buộc backup/restore | `scripts/lib/production-readiness.ts` | Có thể phát hành khi chưa khôi phục được dữ liệu |

### P1 — Hợp đồng bài học, chất lượng 3D và dữ liệu học tập

| ID | Vấn đề | Khu vực code chính |
|---|---|---|
| P1-01 | Contract 7 phần hiện hành không trùng 7 mục DOCX | `cubeLessonJourney.ts`, players, legacy adapter |
| P1-02 | Submission đang gắn sai phần | practical panel/API/service/registry/showcase |
| P1-03 | Camera, nhãn, cạnh khuất và layer mặc định chưa ổn định | `Scene3D.tsx`, `ObjectLabel.tsx`, `GeometryMesh.tsx`, lesson geometry labs |
| P1-04 | Nội dung/công thức/audio chưa có một nguồn canonical | curriculum content, examples, experiments, narration |
| P1-05 | 1.800 câu đạt số lượng nhưng thiếu provenance/review ngữ nghĩa | expanded/canonical question bank và release checklist |
| P1-06 | Approvals cũ có thể còn hiệu lực sau khi content đổi | lesson revision, release status/checklist |

### P2 — Hoàn thiện trải nghiệm và vận hành

| ID | Vấn đề | Khu vực code chính |
|---|---|---|
| P2-01 | Manifest public bị middleware redirect | `src/app/manifest.ts`, `src/middleware.ts` |
| P2-02 | Management V2 local phụ thuộc cờ môi trường khó tái lập | management config/page/shell, build env scripts |
| P2-03 | Lời chào cắt tên theo số từ | `LearningDashboard.tsx`, identity helpers |
| P2-04 | GeoGebra script ngoài chưa có chính sách integrity/fallback phù hợp | `GeoGebraApplet.tsx`, `next.config.ts` |
| P2-05 | AI rate limit theo memory/IP chưa đủ cho nhiều instance | Geo AI ask route và rate limit infrastructure |
| P2-06 | Test UI, a11y và visual regression chưa thành gate | Vitest config, package scripts, Playwright/CI mới |

## 8. Kế hoạch triển khai theo giai đoạn

## Giai đoạn 0 — Khóa hợp đồng, baseline và bằng chứng

### Mục tiêu

Chốt một nguồn sự thật mới trước khi sửa code/data diện rộng.

### Công việc

| ID | Công việc | Đầu ra bắt buộc |
|---|---|---|
| 0.1 | Tạo ADR thay thế hợp đồng 7 phần cũ | Mapping key cũ/mới, 5 progress milestones, quy tắc revision |
| 0.2 | Tạo ADR thay thế semantics practical project cũ | Basic read-only; real product hướng dẫn; student products là private submission workspace |
| 0.3 | Khóa baseline audit | Commit, schema, seed hash, content revision, tài khoản role và lệnh chạy |
| 0.4 | Tạo profile chạy audit local | Bật đủ Management V2, dùng DB audit riêng, không đổi mặc định production |
| 0.5 | Chuẩn hóa cấu trúc evidence | Thư mục/manifest cho DOM, screenshot, 3D, audio, content, data và test report |
| 0.6 | Reset review bị stale | Mọi lesson/content/asset thay đổi sau approval phải trở về `needs-pedagogy-review` |

### Khu vực code/tài liệu

- `src/modules/curriculum/domain/cubeLessonJourney.ts`
- `src/modules/curriculum/domain/lesson.ts`
- `src/modules/curriculum/infrastructure/legacyCurriculumAdapter.ts`
- `src/modules/practical-project/domain/activityRegistry.ts`
- `scripts/lib/production-build-env.ts`
- `docs/adr/`

### Exit gate

- Có ADR được duyệt cho hai xung đột contract.
- Có test mapping key/progress cũ sang mới.
- Audit DB tách riêng và có lệnh tái lập.
- Không có approval nào được tính hợp lệ nếu revision/hash không khớp.

### Rollback/data note

Chưa xóa enum/key cũ. Compatibility adapter tồn tại cho đến sau khi dữ liệu production đã migrate, đo không còn consumer cũ và có bản sao lưu phục hồi được.

## Giai đoạn 1 — Sửa logic P0, bảo mật và toàn vẹn dữ liệu

### Mục tiêu

Loại bỏ các lỗi có thể làm lộ dữ liệu, chấm sai, dùng nội dung đã archive, bỏ sót media hoặc báo notification sai.

### Work packages

| ID | Công việc | Thay đổi chính | Bằng chứng |
|---|---|---|---|
| 1.1 | Tenant scope bài tập | Resolve teacher/class/assignment trước khi query; không fallback toàn hệ thống theo shape; cân nhắc `exerciseId` trong session/submission | Integration hai giáo viên/hai học sinh cùng shape |
| 1.2 | Typed math grading | Tách choice, exact text, numeric, formula, unit; parser/canonical AST; tolerance khai báo rõ | Unit cases `314 ≠ 3.14`, `23 ≠ 2×3`, `2a+2b = 2(a+b)` |
| 1.3 | Archived remediation | Bỏ SQL trùng; dùng repository selector chỉ lấy `published` | Archived không xuất hiện, exclusion vẫn đúng |
| 1.4 | Media deletion outbox | Ghi object key vào queue trong transaction; xóa storage sau commit; retry idempotent | Integration success/failure/retry, không thất lạc key |
| 1.5 | Notification outbox/status | `not_configured/queued/sent/failed`; mask PII; chỉ đặt notified khi provider xác nhận | Provider fake, retry, log redaction |
| 1.6 | Teacher invite mới | Token entropy cao, hash-at-rest, expiry, max uses, scope, generic lookup response, rate limit | Expiry, reuse, brute force, concurrent redemption |
| 1.7 | Rate limit phân tán | Store dùng chung theo actor/endpoint/token hash, fail policy rõ | Multi-instance simulation |
| 1.8 | Backup release gate | `backupAndRestoreVerified=false` phải fail readiness | Unit + dry-run readiness |

### Migration dự kiến

- Thêm `exerciseId` hoặc attribution tương đương vào assessment session/submission nếu tracing hiện tại chưa đủ.
- Thêm bảng invite mới; giữ legacy code trong cửa sổ chuyển đổi có kiểm soát.
- Thêm persistent object-deletion outbox không bị cascade cùng học sinh.
- Thêm notification outbox và metadata provider/message/state/timestamps.

### Exit gate

- Toàn bộ regression P0 xanh trên DB audit sạch.
- Không log PII/secret trong test log.
- Migration forward và rollback/compensation đã chạy thử.
- Không triển khai nội dung diện rộng nếu 1.1–1.6 chưa `verified`.

## Giai đoạn 2 — Xây contract và component dùng chung cho 7 mục

### Mục tiêu

Tạo một implementation canonical cho cả 9 bài thay vì tiếp tục phân nhánh giữa player hình lập phương và player dùng chung.

### Work packages

| ID | Công việc | Khu vực chính | Điều kiện nghiệm thu |
|---|---|---|---|
| 2.1 | Domain contract mới | `cubeLessonJourney.ts`, lesson revision, legacy adapter | 7 key mới + mapping cũ + 5 milestones có unit test |
| 2.2 | Lesson shell dùng chung | lesson route, `CubeLessonPlayer.tsx`, `RectangularPrismLessonPlayer.tsx` | Cùng header, navigation, title, progress và error boundary cho 9 bài |
| 2.3 | Examples/practice tabs | Component mới dùng `role=tablist/tab/tabpanel` | Arrow keys, Home/End, focus, selected state và deep link hoạt động |
| 2.4 | Basic build guide | Tách khỏi `PracticalProjectPanel.tsx` | Không upload/submit/API mutation ở mục 5 |
| 2.5 | Real-product guide | Component hướng dẫn mục 6 | Không nhúng submission panel; ảnh từng bước đúng và có alt |
| 2.6 | Private submission workspace | practical API/service/repository | Chỉ mục 7, chỉ project mục 6, chỉ bài của user hiện tại |
| 2.7 | Content/viewer registry | Curriculum content, experiments, narration, geometry scene profiles | Một nguồn canonical cho text, parameter, scene, formula và audio cue |

### Nguyên tắc Next.js/React

- Route/page giữ trách nhiệm auth và tải dữ liệu; tương tác 3D/tab/upload nằm trong Client Component nhỏ nhất cần thiết.
- Không nhân bản fetch ở nhiều client component; định nghĩa ranh giới cache và invalidation rõ.
- Dynamic import phần WebGL/GeoGebra nặng, giữ placeholder có kích thước cố định để tránh CLS.
- Route handler xác thực và authorize lại ở server; không tin trạng thái role/activity gửi từ client.
- Mọi async action có pending, success, error và retry; ngăn submit trùng.
- URL/deep link giữ được section/tab hiện tại và back navigation khôi phục state hợp lý.

### Exit gate

- Component contract test cho cả 7 mục.
- API từ chối submission sai activity dù client bị sửa.
- Progress cũ chuyển đổi đúng và không bị đánh dấu hoàn thành sai.
- Không có public child-media gallery.

## Giai đoạn 3 — Hoàn thiện hình hộp chữ nhật làm vertical slice

### Mục tiêu

Đạt toàn bộ [42 mục nghiệm thu](./FEEDBACK_42_ACCEPTANCE_MATRIX.md) trên một bài trước khi nhân rộng.

### Work packages

| ID | Nội dung | Kết quả đích |
|---|---|---|
| 3.1 | Header/navigation | Đúng 4 nhãn mới, bỏ subtitle cũ, mô hình đại diện đúng và cân giữa |
| 3.2 | Khám phá | Chọn được đỉnh/cạnh/đường chéo/mặt; trạng thái rõ; kết luận đúng 6 mặt, 8 đỉnh, 12 cạnh, 4 đường chéo không gian |
| 3.3 | Hình thành diện tích xung quanh | Khai triển 6 mặt đúng; bốn mặt bên tạo hình chữ nhật dài `2(a+b)`, rộng `c`; suy ra `Sxq=2(a+b)c` |
| 3.4 | Hình thành thể tích | Mô hình hộp chữ nhật đúng ba kích thước; `V=abc`; không tái dùng panel sai |
| 3.5 | Ghi nhớ | `Sxq`, `Stp`, `V`, ký hiệu `a,b,c`, đơn vị và audio đồng nhất |
| 3.6 | 5 ví dụ | Mỗi ví dụ có dữ kiện, lời giải từng bước, đơn vị và mô hình tham số riêng |
| 3.7 | Luyện tập | Chỉ nằm ở tab thứ hai; grading typed; feedback có hướng sửa |
| 3.8 | Basic build | Tiêu đề đúng, bước ngắn, hình khai triển hộp chữ nhật, không tai dán, không stats và không upload |
| 3.9 | Real product | Bước ngắn, hình riêng từng bước, không metrics/note/submission nhúng |
| 3.10 | Student products | Private upload/manage-own-submission, project nguồn là mục 6, không nhận basic build |
| 3.11 | Viewer/a11y | Camera, nhãn, cạnh khuất, keyboard, DOM summary, reduced motion và fallback |
| 3.12 | Evidence pack | DOM/E2E, visual, 3D, content, audio và data evidence cho mọi mục |

### Exit gate

- 42/42 mục `verified`, không phải chỉ kiểm tra bằng mắt một viewport.
- Review toán học và sư phạm có reviewer, revision/hash và ngày.
- Visual snapshots qua ở 375/768/1024/1440.
- Không còn hình cube thay cho cuboid trong 3D, khai triển hoặc hình từng bước.
- Đây là gate bắt buộc trước khi rollout 8 bài còn lại.

## Giai đoạn 4 — Rollout tám hình còn lại

### Thứ tự rollout

1. Hình lập phương, lăng trụ đứng tam giác, lăng trụ đứng tứ giác.
2. Hình chóp tam giác đều, hình chóp tứ giác đều.
3. Hình trụ, hình nón, hình cầu.

### Cách triển khai cho mỗi bài

1. Khóa content spec theo [ma trận nội dung](./LESSON_CONTENT_CORRECTION_MATRIX.md).
2. Tạo/hiệu chỉnh geometry profile: camera, label anchors, visible/hidden edges, semantic layers.
3. Tạo formula steps, full net/lateral net nếu hình có khai triển hợp lệ.
4. Viết ví dụ, luyện tập và lời giải; kiểm tra parameter-model parity.
5. Đồng bộ narration/audio với text canonical.
6. Hoàn thiện basic build, real product và private student-product workspace.
7. Chạy content, audio, visual, E2E và privacy gates.
8. Chỉ chuyển sang bài tiếp theo khi bài hiện tại `verified`.

### Điều kiện đặc biệt

- Chóp tam giác đều phải phân biệt “đáy đều + các mặt bên tam giác cân bằng nhau” với tứ diện đều.
- Chóp tứ giác đều hiện có nội dung ký hiệu nhầm `S.ABC`; đây là blocker phát hành cho đến khi sửa thành `S.ABCD` và đúng bốn mặt bên.
- Hình cầu không có hình khai triển phẳng; không dựng “net” giả.
- Hình cong không dùng nét đứt như cạnh đa diện nếu đường đó không có ý nghĩa hình học.

### Exit gate

- 9/9 bài cùng một contract, cùng chuẩn UX và cùng schema evidence.
- Không bài nào được đánh dấu release-ready chỉ vì route render được.
- Content approval gắn đúng revision/hash hiện tại.

## Giai đoạn 5 — Làm sạch assessment và question bank

### Mục tiêu

Chuyển từ “đủ 1.800 bản ghi” sang “đủ câu đã được kiểm chứng, truy nguyên và chấm đúng”.

### Work packages

| ID | Công việc | Quy tắc |
|---|---|---|
| 5.1 | Khóa blueprint | Dùng 10 câu theo tỷ lệ 4 dễ/4 trung bình/2 khó; tạo version mới, không sửa ngầm blueprint đã dùng |
| 5.2 | Canonical answer schema | Mỗi câu khai báo answer kind, tolerance, unit, accepted forms và explanation |
| 5.3 | Provenance | Mỗi câu có source document/page/section hoặc cờ authored + reviewer; asset có provenance/license |
| 5.4 | Semantic review | Review toán học, wording, độ khó, distractor, hình và lời giải; reset các checkbox cũ thiếu bằng chứng |
| 5.5 | Duplicate/leakage audit | Phát hiện câu trùng, đáp án lộ trong prompt/asset, distractor vô nghĩa và lệch shape |
| 5.6 | Asset parity | Giá trị trên hình khớp stem/answer; alt text mô tả đủ để không phụ thuộc ảnh |
| 5.7 | Release sampling | Sampling có trọng số cho 9 hình × 3 mức khó × loại câu; lưu report |

### Exit gate

- Không còn câu release-ready thiếu provenance hoặc semantic approval.
- Grading typed chạy qua corpus regression.
- Blueprint version và question-set hash được lưu trong assessment session.
- Archived/unpublished questions không thể lọt vào practice, exam hoặc remediation.

## Giai đoạn 6 — Hoàn thiện dashboard, Management và hệ thống UI

### Work packages

| ID | Công việc | Kết quả đích |
|---|---|---|
| 6.1 | Naming/navigation | “Hình khối trong thực tiễn”, “Hôm nay luyện tập gì”, “Hôm nay kiểm tra gì”, “Toán 7” đúng mọi breakpoint |
| 6.2 | Greeting | Helper hiển thị tên theo role/identity, không lấy hai từ cuối bằng heuristic |
| 6.3 | Management V2 audit profile | Một lệnh bật đủ read/write/UI flags trên DB audit; không đổi mặc định production |
| 6.4 | Management responsive | Touch target ≥44 px, drawer/sidebar đúng breakpoint, focus/escape và scroll containment |
| 6.5 | Page titles/metadata | Title có ngữ cảnh cho lesson và management, không dùng tiêu đề chung |
| 6.6 | PWA manifest | Public manifest trả 200 và hợp lệ khi chưa đăng nhập |
| 6.7 | External applet | Load policy, timeout, error fallback, CSP/integrity strategy và no-layout-shift placeholder |
| 6.8 | Empty/loading/error states | Có recovery action, `aria-live` phù hợp, không báo thành công giả |

### Exit gate

- Student, teacher và admin journeys qua keyboard-only và mobile touch smoke.
- Management V2 chạy tái lập từ profile audit.
- Manifest và asset public không bị auth redirect.
- Không có page-level horizontal overflow.

## Giai đoạn 7 — Tự động hóa kiểm thử và phát hành

### Hạ tầng kiểm thử cần bổ sung

- ESLint thực với TypeScript, React Hooks và accessibility rules; không gọi `tsc` là lint.
- Vitest include component tests `.test.tsx` với DOM environment phù hợp.
- Playwright với seeded audit DB và fixture cho public/student/teacher/admin.
- Visual snapshots cho 9 hình × trạng thái đại diện × 4 viewport chính.
- Accessibility scan tự động và kiểm tra keyboard thủ công cho luồng trọng yếu.
- CI chạy migration, typecheck, lint, unit/integration, production build, E2E và lưu artifacts.
- Helper cleanup SQLite chung có đóng connection, retry/backoff và workspace tạm riêng để loại `EBUSY`.

### Release gates

| Gate | Điều kiện pass |
|---|---|
| Code | Typecheck, ESLint, unit, integration và component tests đều xanh |
| Build | Production/Cloudflare build xanh từ môi trường sạch |
| E2E | 9 bài × 7 mục, RBAC, assessment, submission, management, manifest qua |
| Visual | Không regression ngoài baseline được duyệt ở 375/768/1024/1440 |
| Accessibility | WCAG AA các luồng trọng yếu; keyboard và screen-reader summary hoạt động |
| Content | Công thức, hình, lời giải, audio và source approval đúng revision |
| Data | Migration/rollback rehearsal, backup và restore đã xác minh |
| Privacy/security | Tenant isolation, private media, invite, notification và deletion outbox qua test |
| Operations | Log/alert/runbook/provider health và restore drill có bằng chứng |

Không triển khai production trong thời gian remediation cho đến khi mọi gate bắt buộc `verified`.

## 9. Kế hoạch database và migration

| Migration | Thay đổi dự kiến | Tương thích/rollback |
|---|---|---|
| M1 | Attribution `exerciseId` hoặc khóa tương đương cho assessment session/submission | Nullable trước, backfill, validate, rồi mới siết ràng buộc |
| M2 | Bảng teacher invite hash/expiry/maxUses/scope/redeemedAt | Chạy song song legacy code có deadline; không log raw token |
| M3 | Object deletion outbox | Queue nằm ngoài cascade; worker idempotent; giữ tombstone/audit tối thiểu |
| M4 | Notification outbox + provider state | Backfill boolean cũ thành trạng thái legacy/unknown, không suy diễn `sent` |
| M5 | Practical activity semantics | Alias `creative_build` trong đọc; chặn write `basic_build`; migrate về `real_product` có kiểm chứng |
| M6 | Content/review revision hash | Approval tự hết hiệu lực khi text/formula/audio/asset hash đổi |
| M7 | Blueprint/question set version | Session cũ giữ version cũ; session mới dùng blueprint 4/4/2 |

Quy trình mỗi migration:

1. Backup DB audit và xác minh restore.
2. Chạy migration trên bản sao có dữ liệu thực tế đã khử nhạy cảm.
3. Chạy invariant queries trước/sau.
4. Chạy integration/E2E liên quan.
5. Ghi row counts, orphan counts, checksum và thời gian chạy.
6. Chỉ siết constraint sau khi backfill được xác minh.
7. Có rollback hoặc compensation plan; không dùng thao tác phá hủy một bước.

## 10. Ma trận kiểm thử bắt buộc

| Lớp bằng chứng | Phạm vi | Artifact tối thiểu |
|---|---|---|
| `DOM/E2E` | Điều hướng, tab, auth, submission, management, manifest | Playwright report + trace khi fail |
| `VIS` | Layout, typography, overflow, trạng thái UI | Screenshot diff 375/768/1024/1440 |
| `3D` | Hình dạng, camera, nhãn, cạnh khuất, layer, tham số | Snapshot/video quay + scene assertions |
| `CONTENT` | Công thức, thuật ngữ, ví dụ, lời giải, đơn vị | Review sheet gắn revision/hash |
| `AUDIO` | Lời đọc, ký hiệu, thứ tự bước, đồng bộ text | Transcript diff + playback review |
| `DATA` | Tenant, migration, provenance, privacy, outbox | Query report + integration logs đã mask |
| `A11Y` | Keyboard, focus, ARIA, contrast, reduced motion, fallback | axe report + manual checklist |
| `PERF` | WebGL/load/CLS/input responsiveness | Lighthouse/Web Vitals + bundle report |

### Ca kiểm thử tối thiểu cho mỗi bài

- Mở trực tiếp từng section bằng URL và back/forward browser.
- Chuyển đủ 7 mục bằng chuột, touch và keyboard.
- Tab ví dụ/luyện tập giữ state đúng và thông báo selected state.
- Xoay mô hình ở ít nhất ba góc nhìn; kiểm tra cạnh khuất và nhãn.
- Bật/tắt layer liên quan; kiểm tra không có layer thừa mặc định.
- Phát audio ở từng công thức; so với text canonical.
- Chạy 1 bài đúng, 1 bài sai, 1 input không hợp lệ, 1 input có đơn vị.
- Kiểm tra basic build không tạo request upload.
- Kiểm tra section 7 chỉ đọc/ghi submission của chính học sinh và chỉ cho real-product.
- Chạy ở bốn viewport chính và với reduced motion.

## 11. Quản lý asset, audio và nguồn nội dung

- Lưu manifest asset với `assetId`, shape, section, source/provenance, author/license, alt text, revision và reviewer.
- Tách asset minh họa bài học khỏi media bài nộp học sinh.
- Không dùng ảnh chụp màn hình DOCX làm UI production nếu có thể dựng SVG/3D/DOM chính xác hơn.
- Hình khai triển phải có kiểm tra topology/dimensions, không chỉ kiểm tra file tồn tại.
- Audio sinh từ text canonical đã khóa; không sửa audio độc lập với formula copy.
- Mỗi thay đổi text/formula/asset/audio làm content hash đổi và vô hiệu approval cũ.
- Media trẻ em là private-by-default, URL có thời hạn, không index và không xuất hiện trong gallery công khai.

## 12. Backlog thực thi cấp cao

| ID | Ưu tiên | Phụ thuộc | Hạng mục | Trạng thái | Evidence cần có |
|---|---|---|---|---|---|
| B-001 | P0 | — | ADR 7 mục + progress mapping | `not-started` | ADR + unit tests |
| B-002 | P0 | B-001 | ADR practical/privacy | `not-started` | ADR + API contract tests |
| B-003 | P0 | — | Tenant isolation teacher exercise | `not-started` | Integration multi-tenant |
| B-004 | P0 | — | Typed math grading | `not-started` | Corpus unit tests |
| B-005 | P0 | — | Published-only remediation | `not-started` | Route integration |
| B-006 | P0 | — | R2 deletion outbox | `not-started` | Migration + retry integration |
| B-007 | P0 | — | Notification outbox/status/PII mask | `not-started` | Provider integration/log audit |
| B-008 | P0 | — | Secure teacher invite | `not-started` | Security tests |
| B-009 | P0 | — | Backup/restore release gate | `not-started` | Readiness test + drill |
| B-010 | P1 | B-001,B-002 | Canonical 7-section components | `not-started` | Component/E2E |
| B-011 | P1 | B-010 | Examples/practice accessible tabs | `not-started` | Keyboard/ARIA tests |
| B-012 | P1 | B-002,B-010 | Basic/real/submission split | `not-started` | UI + server authorization |
| B-013 | P1 | B-010 | Viewer framing/labels/hidden edges | `not-started` | Unit + visual/3D |
| B-014 | P1 | B-004,B-010,B-013 | Rectangular-prism 42-point slice | `not-started` | 42/42 evidence |
| B-015 | P1 | B-014 | Cube and prism rollout | `not-started` | Lesson evidence packs |
| B-016 | P1 | B-014 | Pyramid rollout | `not-started` | Lesson evidence packs |
| B-017 | P1 | B-014 | Curved-solid rollout | `not-started` | Lesson evidence packs |
| B-018 | P1 | B-004 | Question-bank semantic/provenance review | `not-started` | Reviewed corpus report |
| B-019 | P1 | B-018 | Versioned 4/4/2 blueprint | `not-started` | Distribution/session tests |
| B-020 | P2 | — | Public manifest | `not-started` | Unauthenticated 200 E2E |
| B-021 | P2 | — | Display-name helper | `verified` | `src/lib/displayName.test.ts` + typecheck |
| B-022 | P2 | — | Management V2 audit profile | `not-started` | Repro command + smoke |
| B-023 | P2 | B-022 | Management responsive/a11y | `not-started` | Visual/a11y evidence |
| B-024 | P1 | B-003..B-023 | Full Playwright/visual CI | `not-started` | CI artifacts |
| B-025 | P0 | B-009,B-024 | Production release review | `blocked` | Tất cả release gates |

## 13. Definition of Done toàn dự án

Một cập nhật chỉ được chuyển sang `verified` khi:

1. Requirement có ID và trace tới DOCX/tài liệu/code.
2. Code, schema, content và audio liên quan dùng cùng revision.
3. Unit/integration/component/E2E phù hợp đều qua.
4. Có screenshot/3D/audio/content evidence nếu thay đổi hiển thị hoặc bài giảng.
5. Accessibility và responsive được kiểm tra ở viewport quy định.
6. Không có lỗi P0 mở hoặc regression bảo mật/quyền riêng tư.
7. Migration có backup/restore và kết quả invariant.
8. Review toán học và sư phạm có người duyệt, ngày và hash.
9. Build production từ môi trường sạch qua.
10. Release status ghi commit, schema, content revision, environment và artifact; không dùng số liệu audit cũ như bằng chứng mới.

## 14. Thứ tự bắt đầu đề xuất

Thứ tự triển khai thực tế nên là:

1. Hoàn thành Giai đoạn 0 để khóa contract.
2. Làm song song các work package P0 độc lập ở Giai đoạn 1.
3. Xây component contract chung ở Giai đoạn 2.
4. Dùng hình hộp chữ nhật làm vertical slice và đạt 42/42.
5. Rollout theo ba nhóm hình ở Giai đoạn 4.
6. Làm sạch question bank song song sau khi typed grading đã ổn định.
7. Hoàn thiện Management/PWA/system UX.
8. Chạy toàn bộ release gates; chỉ khi đó mới xem xét phát hành.

Điểm dừng bắt buộc gần nhất là: **không nhân rộng sang tám bài còn lại trước khi hình hộp chữ nhật có đủ bằng chứng 42/42 và không mở submission sai phần**.

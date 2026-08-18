# Kiến trúc thực hành tạo hình và sản phẩm học sinh

**Trạng thái:** Đã chốt để triển khai theo vertical slice
**Ngày chốt:** 2026-08-17
**Phạm vi hiện tại:** chín bài hình khối trong curriculum

## 1. Mục tiêu

Hai phần thực hành giúp học sinh chuyển từ quan sát công thức sang tạo ra một
sản phẩm thật:

1. **Xếp khối cơ bản:** làm đúng một mô hình theo hướng dẫn từng bước.
2. **Thử thách sáng tạo:** dùng kiến thức về khối để tạo một sản phẩm có chủ đích,
   giải thích lựa chọn và chia sẻ ảnh hoặc video kết quả.

Kiến trúc phải hỗ trợ hướng dẫn bằng hình ảnh chân thực, nộp sản phẩm riêng tư,
nhận xét giữa học sinh và giáo viên, yêu cầu làm lại khi sản phẩm chưa đạt và chỉ
giữ hai lần nộp gần nhất để kiểm soát dung lượng. Luồng này không làm sai lệch
tiến độ lý thuyết hiện có.

## 2. Phạm vi MVP

### Có trong MVP

- Hai hoạt động thực hành cho mỗi bài học.
- Hướng dẫn vật liệu, an toàn, từng bước cắt/gấp/xếp và checklist tự kiểm tra.
- Học sinh tham khảo từng bước nhưng không phải đánh dấu hoàn thành; khi làm xong,
  dùng một thao tác để tải ảnh/video rồi nộp.
- Giáo viên phụ trách và admin xem, nhận xét hoặc yêu cầu làm lại khi cần.
- Trong menu `Học sinh`, tab `Sản phẩm thực hành` dùng chung cho giáo viên và admin:
  có thể lọc theo loại hoạt động, hình khối, lớp và trạng thái; admin lọc thêm theo
  giáo viên phụ trách.
- Khi yêu cầu làm lại, nhận xét là bắt buộc và hiển thị rõ trên màn hình học sinh.
- Mỗi hoạt động/context chỉ giữ hai lần nộp gần nhất, gồm cả ảnh và video.
- Giáo viên có thể giao một hoạt động thực hành cho lớp với hạn nộp riêng.
- Tệp được lưu riêng tư trên Cloudflare R2; metadata và trạng thái nằm trong
  Turso.

### Chưa có trong MVP

- Thư viện sản phẩm công khai, lượt thích hoặc bình luận giữa học sinh.
- Livestream, chỉnh sửa video, nhận diện nội dung tự động hoặc chấm điểm bằng AI.
- Cloudflare Stream; chỉ cân nhắc khi quy mô xem video hoặc nhu cầu chuyển mã tăng.
- Làm giàu ngân hàng trắc nghiệm; đây là một luồng sản phẩm độc lập.

## 3. Hành trình bài học bảy phần

```text
1. Khám phá
2. Hình thành công thức
3. Ghi nhớ công thức
4. Ví dụ
5. Luyện tập
6. Xếp khối cơ bản
7. Thử thách sáng tạo
```

Phần 1-5 tạo thành **tiến độ kiến thức**. Phần 6-7 là **hướng dẫn thực hành** và
không tạo phần trăm theo từng bước. Việc chưa nộp sản phẩm không được làm giảm
phần trăm kiến thức đã đạt.

Nếu giáo viên giao thực hành bắt buộc, dashboard hiển thị một nghĩa vụ riêng
gồm trạng thái, hạn nộp và phản hồi. Nghĩa vụ này không thay đổi quy tắc hoàn
thành phần 1-5. Học sinh đã hoàn thành bài vẫn được quay lại thực hành; nếu giáo
viên yêu cầu làm lại, học sinh được nộp một lần mới.

## 4. Mô hình nội dung thực hành

Mỗi phiên bản hoạt động gồm:

- `lessonKey`, revision bài học và loại `basic_build | creative_build`;
- mục tiêu học tập và sản phẩm đầu ra;
- danh sách vật liệu, vật liệu thay thế và cảnh báo an toàn;
- các bước có tiêu đề, mô tả, mẹo, tiêu chí hoàn thành và hình minh họa;
- checklist tự đánh giá;
- gợi ý giải thích sản phẩm dành cho học sinh;
- rubric nhận xét ngắn dành cho giáo viên;
- provenance của nội dung và trạng thái duyệt sư phạm.

Registry nội dung là nguồn chuẩn cho cả chín bài. Trước lần nộp đầu tiên, server
ghi snapshot phiên bản hoạt động vào `practical_activity_versions` theo kiểu
`insert-if-absent`; vì vậy các bài mở rộng không phụ thuộc vào việc sửa tay từng
foreign key trong database, nhưng snapshot đã phát hành vẫn bất biến.

Hình AI chỉ là **hình hướng dẫn**, không được trình bày như ảnh sản phẩm thật của
học sinh. Mỗi hình cần lưu prompt/version, người duyệt và nhãn nội bộ
`ai_assisted`; giáo viên phải duyệt tính đúng hình học, thứ tự thao tác, vật liệu
và an toàn trước khi publish. Nội dung đã publish là bất biến; chỉnh sửa tạo
version mới để sản phẩm cũ vẫn đọc đúng hướng dẫn tại thời điểm thực hiện.

Hình hướng dẫn đã publish là curriculum media, không chứa dữ liệu học sinh và
được phát hành qua một R2 bucket public riêng có cache dài. Student submission
dùng R2 bucket private riêng; không mở public access cho bucket chứa ảnh/video
học sinh và không trộn hai loại asset vào cùng một bucket.

## 5. Mô hình miền

### 5.1 Aggregate và bảng đích

| Bảng | Vai trò |
|---|---|
| `practical_activity_versions` | Snapshot bất biến của hướng dẫn, rubric và provenance đã publish |
| `practical_submissions` | Sản phẩm logic, chủ sở hữu, assignment và trạng thái review hiện tại |
| `practical_submission_attempts` | Tối đa hai lần nộp gần nhất của một sản phẩm/context |
| `practical_submission_assets` | Metadata ảnh/video và trạng thái upload R2 |
| `practical_comments` | Hội thoại riêng tư gắn với submission/lần nộp |
| `practical_moderation_events` | Audit yêu cầu làm lại, retention, ẩn nội dung và xử lý an toàn |

Không tái sử dụng `student_submissions`: bảng đó là kết quả assessment có điểm,
đáp án và assessment session. Sản phẩm thực hành có media, lần nộp, hội thoại và
vòng đời review khác hoàn toàn.

### 5.2 Trường dữ liệu chính

`practical_activity_versions`:

- `id`, `lesson_key`, `lesson_revision`, `activity_type`, `version`;
- `title`, `objective`, `content_snapshot`, `rubric_snapshot`;
- `provenance_snapshot`, `status`, `published_by`, `published_at`;
- unique `(lesson_key, activity_type, version)`.

`practical_submissions`:

- `student_id`, `activity_version_id`, `assignment_id` nullable;
- snapshot `teacher_id`, `classroom_id`, `academic_year_id` tại lúc tạo;
- `status`, `latest_attempt_id`, `latest_attempt_number`,
  `last_teacher_action_at`;
- `created_at`, `updated_at`, `archived_at`.

`practical_submission_attempts`:

- `submission_id`, `attempt_number`, `student_note`, `checklist_snapshot`;
- `activity_snapshot_version`, `status`, `created_at`, `submitted_at`,
  `teacher_viewed_at`, `redo_requested_at`;
- unique `(submission_id, attempt_number)`;
- chỉ hai attempt mới nhất được giữ ở trạng thái hoạt động; attempt cũ chuyển
  `pruning` rồi bị xóa. `latest_attempt_number` trên submission tiếp tục tăng để
  không tái sử dụng số lần đã xóa.

`practical_submission_assets`:

- `submission_attempt_id`, `asset_type = image | video`;
- server-generated `object_key`, `mime_type`, `byte_size`, checksum;
- `width`, `height`, `duration_seconds` khi có;
- `status`, `created_at`, `ready_at`, `deleted_at`.

`practical_comments`:

- `submission_id`, `submission_attempt_id` nullable, `author_id`, `body`;
- `comment_kind = feedback | redo_reason`;
- `visibility = participants`, `created_at`, `edited_at`, `deleted_at`;
- comment đã sửa vẫn phải có audit event; không hard-delete âm thầm.

### 5.3 Trạng thái

```text
uploading -> submitted -> redo_requested -> uploading (lần nộp mới)
                      \-> pruning -> deleted (khi vượt retention)
```

- Không có bản nháp để học sinh quản lý. `uploading` chỉ là trạng thái kỹ thuật
  tạm thời trong lúc tải/kiểm file và được tự dọn nếu không hoàn tất.
- Một nút `Nộp ảnh/video` bắt đầu upload; sau khi toàn bộ file được verify, hệ
  thống tự chuyển attempt sang `submitted`.
- `submitted` được coi là học sinh đã hoàn thành phần nộp; giáo viên không phải
  bấm duyệt từng sản phẩm.
- Khi sản phẩm chưa đạt, giáo viên bấm `Yêu cầu làm lại` và bắt buộc nhập nhận
  xét. Comment thông thường không âm thầm đổi trạng thái để tránh học sinh hiểu
  nhầm.
- Khi ở `redo_requested`, học sinh thấy nhận xét và nút `Nộp bài làm mới`.
- Giáo viên hiện đang quản lý học sinh và admin được review; quyền xem lịch sử
  được resolve lại ở server. Giáo viên cũ mất quyền xem person-level media sau
  khi học sinh chuyển sang giáo viên mới; attribution lịch sử vẫn giữ nguyên
  nhưng không tự tạo quyền truy cập.
- `submitted` không phải điểm số và không tự động thay đổi tiến độ kiến thức.
- Với assignment bắt buộc, `submitted` được tính là đã nộp đúng nghĩa vụ;
  `redo_requested` mở lại trạng thái cần hành động cho học sinh.

### 5.4 Chính sách chỉ giữ hai lần nộp

- Retention key là `(student_id, activity_version_id, context_key)`.
- Sau khi attempt mới chuyển sang `submitted`, hệ thống chỉ hiển thị attempt hiện
  tại và attempt ngay trước đó.
- Nếu có attempt thứ ba, media và row của attempt cũ nhất được đưa vào deletion
  outbox. R2 xóa thành công rồi database mới hoàn tất purge.
- Trong thời gian retry, attempt cũ không còn được cấp signed read URL. Vì vậy UI
  luôn chỉ thấy tối đa hai lần nộp dù object cleanup có thể hoàn tất sau.
- Giữ một moderation event tối giản gồm số attempt, thời gian và trạng thái đã
  xóa; không giữ ảnh, video, nội dung học sinh hoặc comment của attempt bị purge.
- Không xóa attempt cũ trước khi attempt mới đã verify và submit thành công, để
  lỗi mạng không làm học sinh mất bài gần nhất.

Asset có vòng đời riêng:

```text
uploading -> ready
          -> rejected -> deleted
```

Attempt chỉ chuyển sang `submitted` khi mọi asset tham chiếu đã ở trạng thái
`ready`.

## 6. Assignment thực hành

Aggregate `assignments` hiện có được mở rộng thay vì tạo một hệ thống giao bài
song song:

- thêm `assignment_kind = lesson | practical`;
- assignment thực hành tham chiếu `practical_activity_version_id`;
- có `submission_required`, `due_at`, classroom và creator/owner hiện hành;
- roster và attribution tuân theo kiến trúc classroom hiện có.

Một assignment thực hành không được ghi `student_lesson_progress` của phần 1-5.
Nó tạo `context_key = assignment:<id>` trực tiếp trên `practical_submissions` để
tách lần nộp theo bài giao khỏi lần tự thực hành.

## 7. Lưu trữ media bằng Cloudflare R2

### 7.1 Ranh giới lưu trữ

- **Turso:** quyền sở hữu, metadata, trạng thái, comment, audit và object key.
- **R2 private bucket:** bytes của ảnh/video.
- Không lưu base64/blob trong Turso và không đặt bucket ở chế độ public.
- Không ghi URL có chữ ký vào database; URL luôn được tạo ngắn hạn khi cần.

Object key do server tạo, không nhận đường dẫn từ client:

```text
private/practical/<environment>/<student-id>/<submission-id>/<attempt-id>/<asset-id>.<ext>
```

Tên file gốc chỉ là metadata đã làm sạch và không xuất hiện trong URL.

### 7.2 Hạn mức MVP

Mỗi lần nộp được phép:

- tối đa 4 ảnh, mỗi ảnh tối đa 5 MB;
- JPEG, PNG hoặc WebP;
- tối đa 1 video, tối đa 60 giây và 50 MB;
- video MP4 với H.264/AAC.

Client re-encode ảnh trước upload để giảm dung lượng và loại EXIF. Server vẫn
phải kiểm MIME thực, kích thước sau upload và metadata; validation phía client
không phải biên an toàn.

### 7.3 Upload trực tiếp

```text
Browser -> API tạo upload intent -> URL PUT R2 có chữ ký ngắn hạn
Browser --------------------------> R2 private bucket
Browser -> API finalize -> HEAD/verify R2 -> asset ready hoặc rejected
```

1. API xác thực học sinh, quyền tạo lần nộp mới, quota, MIME và size khai báo.
2. Server tạo attempt/asset ở trạng thái `uploading`, object key ngẫu nhiên và
   presigned PUT URL hết hạn sau khoảng 5 phút.
3. Browser upload trực tiếp tới R2; Worker không proxy file body.
4. Client gọi finalize. Server đọc metadata object, kiểm size/type/checksum;
   image header và MP4 `moov`/track metadata được kiểm bằng bounded range reads
   từ R2. Asset vẫn ở `uploading` cho đến khi xác nhận được dimensions, duration
   và codec, sau đó mới đổi thành `ready`.
5. Khi tất cả asset hợp lệ, finalize tự chuyển attempt sang `submitted`; không có
   bước lưu bản nháp hoặc nút submit thứ hai.
6. Object sai hoặc upload dở được đánh `rejected` và cleanup theo job retry.

CORS của bucket chỉ cho origin production/preview đã khai báo và các method/header
cần thiết. Upload intent có rate limit, quota theo học sinh và idempotency key.

### 7.4 Đọc và xóa

- API kiểm quyền mỗi lần tạo presigned GET URL; mặc định hết hạn khoảng 5 phút.
- Không cache URL ký trong HTML, log, analytics hoặc comment.
- Download dùng `Content-Disposition: inline` với filename an toàn.
- Permanent deletion tạo media-deletion outbox; xóa metadata chỉ hoàn tất sau
  khi object R2 đã xóa hoặc job đã ghi trạng thái retry rõ ràng.
- Attempt `uploading` không finalize được dọn bằng scheduled cleanup.
- Mỗi lần submit thành công chạy retention job; attempt cũ hơn hai lần gần nhất
  bị thu hồi quyền đọc ngay và media được xóa khỏi R2 theo outbox.

### 7.5 Port có thể thay thế

Domain/application chỉ phụ thuộc `MediaStorage`:

```ts
interface MediaStorage {
  createUploadIntent(input: UploadIntentInput): Promise<UploadIntent>
  verifyUploadedObject(input: VerifyObjectInput): Promise<VerifiedObject>
  createReadUrl(input: ReadUrlInput): Promise<SignedReadUrl>
  deleteObject(input: DeleteObjectInput): Promise<void>
}
```

Adapter đầu tiên là R2. Nếu cần Cloudflare Stream sau này, video adapter có thể
thay đổi mà không đổi submission/comment/domain contract.

## 8. API đích

| API | Quyền và trách nhiệm |
|---|---|
| `GET /api/practical/lessons/[lessonKey]` | Trả hai activity version đang publish và submission summary phù hợp vai trò |
| `POST /api/practical/submissions` | Tạo hoặc lấy submission logic idempotent cho activity/context |
| `POST /api/practical/submissions/[id]/attempts` | Bắt đầu lần nộp mới và cấp upload intents sau khi kiểm trạng thái/quota |
| `POST /api/practical/assets/[id]/finalize` | Verify object rồi chuyển asset sang `ready/rejected` |
| `POST /api/practical/submission-attempts/[id]/finalize` | Verify toàn bộ asset và tự chuyển lần nộp sang `submitted` |
| `GET/POST /api/practical/submissions/[id]/comments` | Hội thoại riêng tư trong scope được phép |
| `POST /api/management/practical/submissions/[id]/request-redo` | Teacher/admin yêu cầu làm lại; bắt buộc comment và `expectedAttemptId` |
| `GET /api/management/practical/submissions` | Danh sách sản phẩm mới/theo lớp, bài, trạng thái, học sinh và hạn nộp |

Mọi mutation nhận idempotency key, validate bằng schema ở transport, kiểm quyền
trong application use case và ghi audit cho submit/review/delete/moderation.
Client không được gửi teacher/classroom attribution tùy ý; server resolve từ
membership/assignment và chụp snapshot. Request làm lại phải gửi
`expectedAttemptId`; server chỉ xử lý nếu đó vẫn là lần nộp `submitted` mới nhất,
tránh giáo viên vô tình yêu cầu làm lại một attempt cũ.

## 9. Phân quyền và riêng tư

| Hành động | Học sinh | Giáo viên phụ trách | Admin |
|---|---:|---:|---:|
| Xem hướng dẫn đã publish | Có | Có | Có |
| Tải lên và tạo lần nộp | Chính mình, khi chưa nộp hoặc đang `redo_requested` | Không | Không |
| Xem sản phẩm và comment | Chính mình | Đúng scope quản lý | Toàn hệ thống |
| Nộp lại sau yêu cầu làm lại | Chính mình | Không | Không |
| Yêu cầu làm lại kèm nhận xét | Không | Đúng scope quản lý | Có |
| Ẩn nội dung vi phạm/xử lý audit | Không | Báo cáo | Có |

Không có URL công khai và không có API liệt kê sản phẩm của học sinh khác. Nội
dung comment phải escape/sanitize, giới hạn độ dài, rate limit và hỗ trợ soft
delete có audit. UI nhắc học sinh không quay khuôn mặt, địa chỉ hoặc thông tin cá
nhân nếu không cần thiết.

## 10. UI/UX

### Học sinh

Phần 6 và 7 dùng chung một cấu trúc nhẹ, không xếp quá nhiều card:

1. mục tiêu và thời lượng dự kiến;
2. dải vật liệu + lưu ý an toàn;
3. luồng bước lớn, mỗi lần tập trung vào một thao tác;
4. checklist hoàn thành;
5. một nút `Nộp ảnh/video`, tiến trình upload và trạng thái lần nộp;
6. phản hồi của giáo viên dưới dạng timeline ngắn.

Mobile ưu tiên một cột, nút tiếp tục cố định hợp lý và media picker dùng
camera/file native. Khi mạng lỗi, UI giữ lựa chọn trong phiên hiện tại và cho
retry riêng file lỗi; không tạo bản nháp lâu dài trên server.

| Trạng thái | Học sinh nhìn thấy | Hành động |
|---|---|---|
| `uploading` | Đang tải sản phẩm lên | Chờ hoặc thử lại file lỗi |
| `submitted` | Đã nộp sản phẩm | Xem sản phẩm và phản hồi |
| `redo_requested` | Giáo viên đề nghị em làm lại + nhận xét | `Nộp bài làm mới` |

Trạng thái `redo_requested` dùng màu nhắc nhở ấm, không dùng màu đỏ hoặc câu chữ
tạo cảm giác bị phạt.

### Giáo viên và admin

Không thêm menu cấp cao mới:

- chi tiết **Lớp học** có tab `Thực hành` và danh sách sản phẩm mới nộp;
- chi tiết **Học sinh** có mục `Thực hành`, hai lần nộp gần nhất và phản hồi;
- **Tổng quan** có chỉ số `Sản phẩm mới nộp`;
- admin dùng cùng workspace nhưng có bộ lọc toàn hệ thống và moderation;
- dung lượng/quota R2 có thể đặt tại `Năm học & thiết lập`.

`Sản phẩm mới nộp` là attempt `submitted` mới nhất chưa có `teacher_viewed_at`.
Khi giáo viên mở chi tiết, hệ thống đánh dấu đã xem theo cách idempotent nhưng
không thay đổi trạng thái phía học sinh.

## 11. Hiệu năng và vận hành

- Danh sách chỉ tải thumbnail/metadata; video không preload trong bảng quản trị.
- Ảnh hướng dẫn được tạo nhiều kích thước; ảnh học sinh có thumbnail async nếu
  cần, nhưng file gốc vẫn private.
- API danh sách phân trang server-side và không tạo signed URL cho item ngoài
  viewport/detail đang mở.
- Theo dõi tỷ lệ upload lỗi, finalize lỗi, asset mồ côi, thời gian review, số lần
  yêu cầu làm lại, retention cleanup lỗi và dung lượng theo loại media.
- Cảnh báo quota trước ngưỡng ngân sách; không tự động nâng gói hoặc chuyển dịch
  vụ mà chưa có quyết định của chủ sản phẩm.

### 11.1 Mốc chi phí để lập ngân sách

Theo bảng giá Cloudflare được kiểm tra ngày 2026-08-17, R2 Standard có free tier
10 GB-month, 1 triệu Class A operations và 10 triệu Class B operations mỗi tháng;
egress Internet miễn phí. Phần storage vượt free tier là 0,015 USD/GB-month.
Cloudflare Stream ở thời điểm kiểm tra tính 5 USD/1.000 phút lưu và 1 USD/1.000
phút phân phối. Giá có thể thay đổi, vì vậy phải kiểm tra lại trang giá chính thức
trước pilot/go-live và không coi các con số này là cam kết cố định. Nguồn:
[R2 pricing](https://developers.cloudflare.com/r2/pricing/) và
[Stream pricing](https://developers.cloudflare.com/stream/pricing/).

## 12. Kế hoạch triển khai

### Giai đoạn 0 - Hợp đồng

- Chốt tài liệu này và ADR 0004.
- Chốt rubric, nội dung và hình hướng dẫn của `rectangular_prism` với giáo viên.

### Giai đoạn 1 - Nền kỹ thuật

- Tạo module `practical-project` theo domain/application/infrastructure.
- Migration bảng, assignment kind, audit/outbox và feature flag.
- Tạo private R2 bucket, CORS, secrets, `MediaStorage` port và R2 adapter.
- Contract/integration test cho quyền, state machine, upload/finalize và purge.

### Giai đoạn 2 - Vertical slice hình hộp chữ nhật

- Làm đủ `Xếp khối cơ bản` và `Thử thách sáng tạo`.
- Tạo hình hướng dẫn, kiểm tra sư phạm/an toàn và gắn provenance.
- Hoàn thiện student upload/auto-submit/comment và danh sách sản phẩm cho giáo viên.

### Giai đoạn 3 - Duyệt thực tế

- Product owner và giáo viên duyệt nội dung, desktop/tablet/mobile.
- Kiểm thử mạng yếu, file sai, upload dở, yêu cầu làm lại, retention hai lần nộp,
  chuyển lớp/giáo viên và xóa tài khoản.
- Chỉ mở rộng khi vertical slice đạt acceptance gate.

### Giai đoạn 4 - Mở rộng chín bài (đã triển khai nội dung local)

- Tái sử dụng contract và UI; mỗi bài có content/rubric/media version riêng.
- Đã đăng ký đủ hai hoạt động và 13 bước hướng dẫn (7 bước cơ bản, 6 bước sáng tạo)
  cho `cube`, `triangular_prism`, `quadrilateral_prism`, `triangular_pyramid`,
  `square_pyramid`, `cylinder`, `cone` và `sphere`.
- Đã tạo bộ hình minh họa local bằng 9Router `cx/gpt-5.5-image`; prompt yêu cầu
  không chữ, không watermark và không dùng hình AI làm mẫu đo chính xác. Số đo và
  trình tự chuẩn vẫn nằm trong nội dung UI/registry và cần duyệt sư phạm trước khi
  publish production.
- Không thêm branch theo hình trong player hoặc storage flow.

### Giai đoạn 5 - Tối ưu video nếu cần

- Đo chi phí, thời gian tải và hành vi xem thực tế.
- Chỉ chuyển video sang Stream khi cần transcoding/adaptive playback hoặc quy mô
  phân phối đủ lớn; ảnh tiếp tục ở R2.

## 13. Acceptance gate

Vertical slice chỉ được coi là sẵn sàng mở rộng khi:

- lý thuyết 1-5 và thực hành 6-7 hiển thị tiến độ tách biệt, đúng resume;
- học sinh không xem được media/comment của học sinh khác;
- teacher không truy cập được học sinh ngoài scope, kể cả qua URL trực tiếp;
- upload sai loại/quá hạn mức không thể trở thành `ready`;
- giáo viên yêu cầu làm lại phải có comment và học sinh nhìn thấy rõ trạng thái;
- attempt thứ ba chỉ để lại hai lần nộp gần nhất; media cũ bị thu hồi quyền đọc
  và xóa khỏi R2 bằng job retryable;
- transfer/archive/permanent delete xử lý attribution và R2 cleanup đúng;
- mobile/tablet hoàn thành được toàn bộ luồng trong điều kiện mạng chậm;
- nội dung, hình AI và rubric đã được giáo viên duyệt;
- typecheck, test, migration rehearsal, security review và production monitoring
  đều đạt.

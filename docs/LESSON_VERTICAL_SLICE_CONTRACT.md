# Lesson vertical-slice contract

Tài liệu này ghi lại biên tái sử dụng của một bài học hình học đã được chấp
nhận. Đây là hợp đồng implementation cho chín hình khối, không thay thế bước
giáo viên duyệt nội dung, hình minh họa, công thức và rubric.

## Hành trình học sinh bảy phần

```text
explore -> formula-discovery -> formula-memory -> examples -> practice -> basic-build -> creative-build
```

| ID ổn định | Nhãn UI | Nhóm tiến độ |
|---|---|---|
| `explore` | Khám phá | Kiến thức |
| `formula-discovery` | Hình thành công thức | Kiến thức |
| `formula-memory` | Ghi nhớ công thức | Kiến thức |
| `examples` | Ví dụ | Kiến thức |
| `practice` | Luyện tập | Kiến thức |
| `basic-build` | Xếp khối cơ bản | Hướng dẫn thực hành |
| `creative-build` | Thử thách sáng tạo | Hướng dẫn thực hành |

Phần 1-5 xác định phần trăm hoàn thành kiến thức. Phần 6-7 không có nút đánh dấu
hoàn thành và không lưu tiến độ theo từng bước; đây là hướng dẫn để học sinh tham
khảo khi làm sản phẩm. Nếu giáo viên giao thực hành bắt buộc, trạng thái nộp bài
và hạn nộp xuất hiện như nghĩa vụ assignment riêng.

Lesson player chỉ sở hữu interaction state tạm thời. Progress, assessment và
practical submission thuộc server API. Admin/teacher preview có thể mở cả bảy
phần và chấm thử cục bộ nhưng không lưu tiến độ, kết quả luyện tập hoặc sản phẩm.

Các ID `workshop` và `CUBE_LESSON_SECTIONS` hiện có là chi tiết tương thích của
code cũ, không phải contract đích. Migration phải chuyển sang registry chung theo
lesson, không tạo thêm hard-code hoặc branch theo hình.

## Lesson contract

`CoreLesson` cung cấp:

- topology, đỉnh/cạnh/mặt có tên và `GeometryModel` độc lập renderer;
- công thức ở dạng plain text, LaTeX và giải thích ngắn cho học sinh;
- ví dụ có đề bài, gợi ý, các bước giải và điều cần nhớ;
- thí nghiệm ảo khi công thức cần thao tác để hình thành trực giác;
- stable internal step IDs phục vụ resume và validation;
- revision, provenance và trạng thái review sư phạm.

Bảy phần là information architecture của UI. Internal lesson steps như
`observe`, `identify`, `manipulate`, `predict`, `verify`, `explain` có thể được
map vào phần 1-4 theo profile bài học; không được dùng số lượng internal step để
suy ra trực tiếp phần trăm UI.

## Viewer contract

Viewer nằm sau `GeometryViewerAdapter`. Một bài có thể dùng Three.js/R3F hôm nay
và SVG/DOM fallback sau này mà không đổi progress hoặc assessment code. Tương
tác bắt buộc:

- xoay/zoom/reset, dừng tự xoay và reduced-motion fallback;
- chọn và hover đỉnh, cạnh, mặt với hai mức highlight khác nhau;
- bật/tắt các lớp mặt, cạnh, đỉnh, đường chéo, đường cao khi bài có;
- đồng bộ lựa chọn với danh sách DOM accessible;
- chỉ mở unfold/2D khi hình thực sự hỗ trợ.

Narration là enhancement. Audio phải version theo bài và giọng; khi thiếu asset,
phần giải thích bằng chữ vẫn sử dụng được. Cấu hình giọng toàn dự án nằm trong
`VBEE_AUDIO_CONFIG`, không được override riêng từng bài.

## Assessment contract

Server chọn snapshot mười câu từ ngân hàng theo hình. Client chỉ nhận public
question, gửi answers bằng session ID, rồi hiển thị tổng kết, bài đã nộp, lời
giải từng câu và remediation. Bộ câu hỏi ổn định trong một attempt và chỉ random
khi tạo session mới.

Preview/admin-local grading phải dùng cùng curated assessment registry với API
session. Không được thay bằng generated fallback nhỏ hơn khi bài đã có ngân hàng
chuẩn. Học sinh hoàn thành bài vẫn được tạo lượt luyện tập mới; lịch sử attempt
không bị ghi đè.

## Practical-project contract

Mỗi bài publish hai `practical_activity_versions`:

- `basic_build`: hướng dẫn tạo mô hình cơ bản, từng bước và tiêu chí kiểm tra;
- `creative_build`: đề bài mở có ràng buộc hình học và gợi ý giải thích sản phẩm.

Activity snapshot gồm mục tiêu, vật liệu, lưu ý an toàn, các bước, hình hướng
dẫn, checklist, rubric và provenance. Hình AI phải được giáo viên duyệt và không
được trình bày như sản phẩm thật của học sinh.

Ảnh/video nộp bài, comment, lần nộp và review state thuộc module
`practical-project`, không thuộc assessment. Media lưu trong private R2; browser
upload trực tiếp bằng URL ký ngắn hạn; Worker chỉ authorize/finalize. Học sinh
không quản lý bản nháp và giáo viên không phải duyệt từng bài. Khi sản phẩm chưa
đạt, giáo viên yêu cầu làm lại kèm comment; hệ thống chỉ giữ hai lần nộp gần
nhất. Hợp đồng
đầy đủ nằm tại `docs/PRACTICAL_PROJECT_ARCHITECTURE.md` và quyết định tại
`docs/adr/0004-seven-part-practical-projects-and-private-r2-media.md`.

## Progress, submission và resume contract

Tiến độ được trả về theo hai namespace:

```ts
type LessonJourneyProgress = {
  knowledge: {
    completedSectionIds: string[]
    currentSectionId: string
    percent: number
    status: 'not_started' | 'in_progress' | 'completed'
  }
  practicalSubmissions: {
    basicBuild: PracticalSubmissionSummary
    creativeBuild: PracticalSubmissionSummary
  }
}
```

- `student_lesson_progress` tiếp tục lưu current resume state của kiến thức theo
  `context_key = self | assignment:<id>`.
- Phần 6-7 không lưu completed step IDs hoặc percent; submission summary dùng
  trạng thái `not_submitted | uploading | submitted | redo_requested` theo
  activity version và context.
- Dashboard nhận DTO/href từ server, không tự suy luận trạng thái từ component.
- Server kiểm revision, quyền assignment, activity version và quyền sở hữu lần
  nộp; client không thể tự gán giáo viên/lớp hoặc sửa lịch sử attempt.
- Knowledge completion không bị mở lại khi học sinh nộp lại sản phẩm thực hành.

## Reuse rule

Chia sẻ contract, state reducer, layout, upload flow và renderer primitive.
Không chia sẻ câu chữ công thức, ví dụ, narration, answer key, hướng dẫn cắt/xếp,
rubric hoặc hình minh họa giữa các bài nếu chưa có lý do sư phạm và test rõ ràng.

Thêm một bài không được sửa route/player bằng branch theo shape. Bài mới đăng ký
profile nội dung, geometry narration, formula narration, guided examples,
question bank và hai practical activity version.

## Rollout hiện tại

Hệ thống có chín bài: `rectangular_prism`, `cube`, `triangular_prism`,
`quadrilateral_prism`, `triangular_pyramid`, `square_pyramid`, `cylinder`, `cone`
và `sphere`.

Các bài đa diện đi qua `InteractiveLessonPlayer.tsx` dùng implementation `PolyhedronLessonPlayer` và presentation profile;
những hình cong dùng interactive profile phù hợp. Topology, ví dụ, công thức,
question bank, narration và practical content vẫn tách theo bài.

`rectangular_prism` là vertical slice đầu tiên và mẫu kiểm thử UI/API. Kiến trúc
thực hành hiện đã mở rộng local cho tám bài còn lại: mỗi bài đăng ký đúng hai
activity (`basic_build`, `creative_build`) và dùng chung bảy phần hành trình.
Phần 6–7 chỉ là hướng dẫn tham khảo/nộp sản phẩm, không tạo tiến độ kiến thức và
không có nút “Đánh dấu hoàn thành”. Hình AI cần được giáo viên duyệt hình học,
an toàn và thứ tự thao tác trước khi bật production.

## Pyramid extension

Structural topology và educational helper là hai contract khác nhau. Hình chóp
tam giác có bốn đỉnh cấu trúc, sáu cạnh cấu trúc và bốn mặt. O/H là special
points; SO/SH là auxiliary edges. Chúng vẫn selectable, hoverable, narratable và
layer-controlled nhưng không làm sai số đỉnh/cạnh hiển thị cho học sinh.

Formula discovery phân biệt `p`, `d = SH` và `h = SO`. Thí nghiệm thể tích dùng
`one-third-comparison`; lăng trụ dùng `layer-fill`. Profile được tái sử dụng cho
họ hình, nhưng tên, ví dụ, assessment và practical content vẫn phải author/test
riêng.

## Project-wide audio standard

Toàn bộ bài học dùng `VBEE_AUDIO_CONFIG`: giọng Vbee
`hn_female_ngochuyen_full_48k-fhg`, tốc độ `0.96`, MP3 128 kbps. Credential chỉ
ở server/local và không commit. Asset nằm tại
`public/audio/<lesson-key>/v<revision>` cùng manifest voice/generation setting.
Script generation từ chối voice/speed override theo bài và resume an toàn sau
lỗi API tạm thời.

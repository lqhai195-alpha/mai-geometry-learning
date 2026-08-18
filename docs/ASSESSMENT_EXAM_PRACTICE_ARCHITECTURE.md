# Kiến trúc Luyện tập tự do và Vào thi

**Trạng thái:** MVP đã triển khai và kiểm thử tại local; chưa commit/push/deploy production  
**Ngày:** 2026-08-17  
**Phạm vi:** Luyện tập tự do của học sinh, bài kiểm tra theo lớp, phiên làm bài, chấm điểm, công bố kết quả và báo cáo  
**Tài liệu cha:** `docs/ARCHITECTURE.md`  
**Liên quan:** `docs/MANAGEMENT_WORKSPACE_ARCHITECTURE.md`, `docs/MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md`

> Tài liệu này là nguồn chuẩn cho đợt triển khai `Luyện tập` và `Vào thi`. Mục tiêu là mở rộng engine đánh giá hiện có, không tạo một hệ thống chấm bài thứ hai và không làm thay đổi contract hành trình bài học bảy phần hoặc trạng thái nộp sản phẩm thực hành.

## 1. Mục tiêu

Hệ thống cần hỗ trợ bốn ngữ cảnh đánh giá khác nhau nhưng dùng chung một nền tảng câu hỏi, phiên làm bài, chấm điểm và lịch sử:

1. Luyện tập trong chuỗi bài học để hoàn thành hành trình của từng hình khối.
2. Luyện tập tự do để học sinh chủ động tạo đề 10 câu theo chủ đề.
3. Bài kiểm tra do giáo viên tổ chức cho một lớp, có thời gian mở đề và giới hạn thời gian làm bài.
4. Luyện lại phần chưa chắc dựa trên nhóm kiến thức học sinh vừa làm sai.

Các mục tiêu sản phẩm:

- Học sinh hiểu rõ mình đang **học**, **tự luyện** hay **vào thi**; không trộn ba mức độ áp lực vào một màn hình.
- Mỗi đề tự luyện có đúng 10 câu, không giới hạn thời gian, được chấm và giải thích ngay sau khi nộp.
- Giáo viên tổ chức bài kiểm tra từ chính lớp mình quản lý và theo dõi được trạng thái tham gia, điểm và chất lượng theo lớp.
- Kết quả giữ đúng lịch sử sau khi học sinh chuyển lớp hoặc chuyển giáo viên.
- Lượt luyện lặp lại không làm sai lệch điểm trung bình trên dashboard.
- Tận dụng màn tổng kết, xem bài đã nộp, lời giải và rèn phần chưa chắc đã có trong Lesson Player.

## 2. Ngoài phạm vi đợt đầu

- Không xây ngân hàng đề cấp trường, marketplace đề hoặc chia sẻ đề giữa nhiều tổ chức.
- Không dùng AI tự sinh câu hỏi để đưa thẳng vào bài kiểm tra chính thức mà chưa có giáo viên duyệt.
- Không giám sát webcam, microphone, tab trình duyệt hoặc hành vi riêng tư của trẻ.
- Không xếp hạng công khai học sinh, lớp hoặc giáo viên.
- Không cho học sinh khiếu nại/chấm lại tự động trong đợt đầu.
- Không hỗ trợ câu tự luận dài hoặc giáo viên chấm tay trong MVP; engine hiện tập trung vào choice, blank và matching có thể chấm xác định.

## 3. Thuật ngữ và phân biệt nghiệp vụ

| Luồng | Số câu | Thời gian | Số lượt | Mục đích | Thời điểm xem lời giải |
|---|---:|---|---|---|---|
| Luyện trong bài học | 10 | Không giới hạn | Không giới hạn | Củng cố và hoàn thành bài học | Ngay sau khi nộp |
| Luyện tập tự do | 10 | Không giới hạn | Không giới hạn | Chủ động ôn một hình/chủ đề | Ngay sau khi nộp |
| Bài kiểm tra theo lớp | Giáo viên cấu hình, tối thiểu 5 và không vượt kho đã duyệt | Server kiểm soát | Mặc định 1 lượt | Đánh giá chính thức trong một khoảng thời gian | Theo chính sách công bố |
| Luyện phần chưa chắc | Bộ ngắn theo topic | Không giới hạn | Không giới hạn | Sửa phần kiến thức còn yếu | Ngay sau khi nộp |

Quy ước tên trong domain:

- `lesson_practice`: luyện tập nằm trong chuỗi bài học.
- `self_practice`: đề tự luyện tại trang `Luyện tập`.
- `classroom_exam`: bài kiểm tra do giáo viên/admin tổ chức cho lớp.
- `teacher_exercise`: bài riêng lấy từ kho câu hỏi giáo viên; giữ để tương thích.
- `remediation`: luyện phần chưa chắc.

Không dùng từ “thi” cho `self_practice`. Không hiển thị đồng hồ hoặc thông báo gây áp lực trong đề tự luyện.

## 4. Quyết định kiến trúc chính

### 4.1 Dùng chung Assessment Engine

Mọi luồng đều đi qua cùng chu trình:

```text
Question source/blueprint
        -> immutable question snapshot
        -> assessment session
        -> draft/autosave
        -> server grading
        -> submission
        -> result view/reporting
```

Frontend không nhận đáp án đúng trước khi chính sách kết quả cho phép. Server là nơi duy nhất chọn câu, kiểm quyền, chấm điểm, quyết định thời gian và ghi kết quả.

### 4.2 Không biến Assignment hiện tại thành Exam

`assignments` hiện đại diện cho bài học/bài giao theo lớp, có thể làm nhiều lượt và chủ yếu gắn với tiến trình nội dung. Bài kiểm tra cần thêm cửa sổ mở đề, thời lượng, giới hạn lượt, công bố kết quả, tự nộp và phiên bản đề bất biến.

Vì vậy kiến trúc đích dùng entity `classroom_exams` riêng, nhưng tái sử dụng assessment session/submission. Cách này tránh một bảng có quá nhiều cột nullable và tránh trộn “bài được giao để học” với “bài kiểm tra chính thức” trong UI và báo cáo.

### 4.3 Question snapshot là bắt buộc

- Tự luyện: snapshot được tạo khi học sinh bắt đầu mỗi lượt.
- Bài kiểm tra: giáo viên duyệt một phiên bản đề; snapshot của phiên bản đó là bất biến sau khi phát hành.
- Session của từng học sinh tiếp tục lưu snapshot phục vụ thứ tự câu/lựa chọn riêng và đối soát.
- Sửa ngân hàng câu hỏi sau này không làm thay đổi kết quả cũ.

### 4.4 Thời gian do server quyết định

- `self_practice` không có deadline sư phạm và không có đồng hồ đếm ngược.
- `classroom_exam` có `open_at`, `close_at` và `duration_seconds`.
- Deadline của lượt thi là `min(started_at + duration_seconds, close_at)`.
- Đồng hồ trình duyệt chỉ hiển thị thời gian server trả về, không tự tạo deadline.
- Hết giờ, server chốt câu trả lời đã lưu và tự nộp; đóng tab không dừng thời gian.

## 5. Điều hướng sản phẩm

### 5.1 Học sinh

Navigation chính:

1. `Hôm nay học gì`
2. `Vào thi`
3. `Luyện tập`

Route đích:

```text
/dashboard
/exams
/exams/[classroomExamId]
/practice
```

Trang `Luyện tập` là nơi tự ôn. Trang `Vào thi` chỉ chứa bài kiểm tra của lớp hiện tại. Hai trang không dùng chung danh sách để tránh học sinh nhầm một đề tự luyện với bài có thời hạn.

### 5.2 Giáo viên và quản trị viên

Sidebar quản lý có hai workspace độc lập `Bài kiểm tra` và `Tự luyện`. Đây vẫn là hai lát cắt trên cùng Assessment Engine, không phải hai engine chấm điểm mới. Bài kiểm tra luôn thuộc một lớp; khi tạo từ workspace toàn cục, người dùng bắt buộc chọn lớp trước:

```text
Lớp học
  -> Chọn lớp
     -> Bài kiểm tra
        -> Danh sách
        -> Tạo/lên lịch
        -> Chi tiết đề
        -> Kết quả
```

Kết quả tự luyện được xem tại:

- `Tự luyện` trong sidebar quản lý, có bộ lọc giáo viên, lớp, hình khối và mức kết quả.
- `Lớp học -> Chi tiết lớp -> Tiến độ học tập` đối với luyện tập trong chuỗi bài học; lịch sử `self_practice` đầy đủ nằm ở workspace `Tự luyện`.
- `Học sinh -> Chi tiết học sinh -> Học tập`.

Menu `Học sinh` chỉ quản lý danh sách và hồ sơ cá nhân. Tiến độ theo chủ đề nằm trong chi tiết lớp; bài kiểm tra và tự luyện có workspace riêng để tránh trùng trạng thái điều hướng. Tạo, lên lịch và công bố đề vẫn giữ classroom ownership dù điểm vào nằm ở chi tiết lớp hay workspace `Bài kiểm tra`.

Admin có cùng khả năng tạo bài kiểm tra trong chế độ hỗ trợ, nhưng phải chọn một lớp và hệ thống luôn ghi actor thực tế.

## 6. UX trang Luyện tập

### 6.1 Màn hình chọn đề

Màn hình dùng một bố cục thoáng, hạn chế chia quá nhiều card:

1. Tiêu đề cá nhân hóa ngắn, ví dụ “Hải muốn ôn phần nào hôm nay?”.
2. Một dải “Lượt đang làm” chỉ xuất hiện khi có session chưa nộp, với nút `Tiếp tục`.
3. Bộ chọn khối dạng tab 7/8/9; mặc định theo lớp hiện tại của học sinh nếu xác định được.
4. Danh sách chủ đề hình học dạng hàng gọn, có trạng thái lần gần nhất và điểm gần nhất.
5. Khu “Gợi ý cho em” chỉ xuất hiện khi có dữ liệu yếu rõ ràng; lời văn mang tính hỗ trợ, không phán xét.
6. Lịch sử gần đây dạng danh sách, không lặp lại thành nhiều thẻ thống kê.

MVP cho học sinh chọn **một hình/chủ đề** trong mỗi lượt. “Ôn tổng hợp theo khối” chỉ mở khi ngân hàng câu hỏi đủ lớn và ma trận trộn chủ đề đã được giáo viên duyệt.

### 6.2 Bắt đầu đề

Khi bấm `Bắt đầu đề 10 câu`:

1. Client gửi lesson/shape key và blueprint được phép.
2. Server kiểm học sinh, chương trình Khối 7-9 và khả năng tạo đủ 10 câu.
3. Server chọn đúng 10 câu theo ma trận, tạo snapshot và session.
4. Client chỉ nhận public question DTO không có đáp án.
5. Nếu học sinh đang có một lượt tự luyện chưa nộp, UI đề nghị `Tiếp tục lượt cũ` hoặc `Bỏ lượt cũ và tạo đề mới`; không âm thầm tạo nhiều draft.

### 6.3 Màn hình làm bài

- Một câu hỏi là một vùng tập trung chính; có bản đồ 10 câu để chuyển nhanh.
- Header hiển thị chủ đề và `Đã trả lời x/10`, không có đồng hồ.
- Mỗi lần chọn/nhập đáp án được lưu cục bộ ngay và autosave lên server sau một debounce ngắn.
- Desktop có bản đồ câu hỏi bên cạnh; mobile dùng thanh tiến trình gọn và action bar cố định.
- Nút `Nộp bài` chỉ là hành động chính khi đã trả lời đủ 10 câu.
- Nếu còn câu trống, hệ thống đưa focus đến câu đầu tiên chưa trả lời và đánh dấu rõ trên bản đồ câu.
- Thoát khỏi trang không mất lượt đang làm; lần sau có thể tiếp tục.

### 6.4 Sau khi nộp

Tái sử dụng luồng đã duyệt trong Lesson Player:

```text
Làm bài -> Đang chấm -> Tổng kết
        -> Xem bài đã nộp
        -> Xem đáp án và lời giải
        -> Luyện phần chưa chắc
```

Màn tổng kết gồm:

- Điểm `x/10` nổi bật.
- Nhận xét cá nhân hóa theo kết quả, không dùng ngôn ngữ gây xấu hổ.
- Nhóm kiến thức cần ôn.
- Nút chính `Xem đáp án và lời giải`.
- Nút `Xem lại bài em đã nộp`.
- Nút `Luyện phần chưa chắc` khi có câu sai.
- Nút `Làm đề mới` đặt sau các hành động xem lại để tránh bấm nhầm.

Mỗi lượt mới phải random lại theo blueprint và ưu tiên tránh lặp câu của vài lượt gần nhất khi ngân hàng đủ lớn. Nếu kho không đủ, hệ thống được phép lặp câu nhưng không được lặp trong cùng một đề.

### 6.5 Lịch sử tự luyện

Mọi submission được lưu và hiển thị:

- Tại trang `Luyện tập`: các lượt gần đây.
- Tại popup profile/kết quả học tập: nhóm theo hình, gắn nhãn `Tự luyện`.
- Tại chi tiết học sinh của giáo viên/admin: toàn bộ lượt, điểm, thời gian và nhóm cần ôn.

Lịch sử hiển thị mọi lượt. Chỉ số tổng quan chỉ lấy lượt mới nhất của từng đơn vị để tránh học sinh làm nhiều lần làm lệch trung bình.

## 7. UX Vào thi của học sinh

### 7.1 Danh sách bài kiểm tra

Trang chia theo trạng thái, ưu tiên bằng danh sách gọn:

- `Đang mở`: có thể bắt đầu hoặc tiếp tục.
- `Sắp diễn ra`: thấy tên, lớp và thời gian mở nhưng chưa vào được.
- `Đã kết thúc`: xem trạng thái tham gia và kết quả nếu đã được công bố.

Mỗi hàng hiển thị tên bài, lớp, thời gian diễn ra, thời lượng, trạng thái và hành động phù hợp. Không hiển thị đáp án/lời giải trong danh sách.

### 7.2 Trước khi bắt đầu

Màn xác nhận nêu rõ:

- Số câu.
- Thời lượng.
- Thời gian đóng bài.
- Số lượt được phép.
- Quy tắc tự nộp khi hết giờ.
- Thời gian thực tế còn lại nếu học sinh vào muộn.

Chỉ khi bấm `Bắt đầu làm bài`, server mới tạo attempt và bắt đầu tính giờ. Reload hoặc đổi thiết bị không tạo lượt mới nếu đang có attempt active.

### 7.3 Trong khi làm bài

- Đồng hồ đếm ngược dựa trên `server_now` và `deadline_at`.
- Đáp án autosave lên server; UI hiển thị `Đã lưu` hoặc `Đang kết nối lại`.
- Reload lấy lại câu hỏi, đáp án đã lưu và thời gian còn lại.
- Khi offline, client giữ bản sao tạm cục bộ và đẩy lại khi kết nối; thời gian server vẫn tiếp tục chạy.
- Trước khi nộp sớm, xác nhận số câu chưa trả lời.
- Khi hết giờ, UI khóa input và chuyển sang trạng thái đang tự nộp.

### 7.4 Sau khi nộp

Chính sách mặc định:

- Giáo viên thấy trạng thái và điểm ngay sau khi server chấm.
- Học sinh thấy “Đã nộp bài” nhưng chưa thấy đáp án/lời giải khi bài kiểm tra vẫn mở.
- Khi giáo viên đóng và công bố kết quả, học sinh xem điểm; mức chi tiết phụ thuộc cấu hình `score_only` hoặc `full_review`.
- Cấu hình mặc định là `manual_after_close + full_review`: giáo viên chủ động công bố sau khi đóng bài, rồi học sinh được xem đầy đủ bài đã nộp và lời giải.

Nếu giáo viên chọn chỉ công bố điểm, expected answer và explanation vẫn không được gửi về client. Chính sách công bố là thuộc tính của bài kiểm tra, không do frontend tự suy luận.

## 8. UX tạo bài kiểm tra của giáo viên

### 8.1 Điểm vào

`Bài kiểm tra -> Tạo bài kiểm tra -> Chọn lớp` hoặc `Lớp học -> Chọn lớp -> Bài kiểm tra -> Tạo bài kiểm tra`.

Workspace `Bài kiểm tra` cho phép bắt đầu luồng tạo đề nhưng không mở biểu mẫu cấu hình trước khi người dùng chọn lớp. Lớp tiếp tục xác định ownership, đối tượng tham gia, ngân hàng câu hỏi, báo cáo và lịch sử.

### 8.2 Cấu hình tạo đề

Biểu mẫu vận hành hiện tại cho phép giáo viên cấu hình trực tiếp:

1. **Số câu hỏi:** nhập số nguyên từ 5 đến 40, đồng thời không được vượt quá số câu duy nhất có trong các nội dung đã chọn.
2. **Thời gian làm bài:** nhập số phút từ 5 đến 180.
3. **Độ khó tổng thể:** chọn `Dễ`, `Trung bình` hoặc `Khó`.
4. **Nội dung:** dropdown có checkbox, cho phép chọn một hoặc nhiều hình khối phù hợp đúng khối lớp.
5. **Lịch và công bố:** thời gian mở, đóng, hướng dẫn và mức chi tiết kết quả.

Hệ thống hiển thị sức chứa của kho câu hỏi theo lựa chọn hiện tại và từ chối phát hành nếu không thể tạo đủ số câu không trùng nhau. Nội dung thuộc khối khác không được gửi qua UI và vẫn bị server từ chối nếu client cố gửi trực tiếp.

`Dễ/Trung bình/Khó` là độ khó của **toàn bộ đề**, không có nghĩa mọi câu trong đề mang cùng một nhãn. Ma trận mặc định:

| Mức đề | Câu dễ | Câu trung bình | Câu khó |
|---|---:|---:|---:|
| Dễ | 60% | 30% | 10% |
| Trung bình | 30% | 50% | 20% |
| Khó | 20% | 40% | 40% |

Số câu lẻ được phân bổ theo phần dư lớn nhất. Nếu một nhóm độ khó thiếu câu nhưng tổng kho vẫn đủ, selector bù từ mức gần nhất, không lặp question ID và vẫn lưu phân bố thực tế trong snapshot để đối soát.

Khi chọn nhiều hình, selector phân phối theo vòng giữa các hình trước khi lấy thêm câu từ một hình có kho lớn hơn. Quy tắc này tránh để Hình lập phương chiếm phần lớn đề chỉ vì ngân hàng của hình này hiện dày hơn.

### 8.3 Wizard hoàn chỉnh trong roadmap

Wizard gồm năm bước:

1. **Thông tin:** tên bài, mô tả ngắn.
2. **Nội dung:** chọn một hoặc nhiều hình/chủ đề phù hợp khối của lớp.
3. **Ma trận:** số câu, kỹ năng, độ khó; dùng preset an toàn làm mặc định.
4. **Thời gian:** thời gian mở, đóng, thời lượng mỗi lượt và số lượt.
5. **Xem trước và phát hành:** kiểm tra toàn bộ câu, thay câu nếu cần rồi khóa phiên bản.

MVP ưu tiên `Tạo từ ngân hàng đã duyệt`. Câu hỏi riêng của giáo viên được phép dùng khi có đủ prompt, đáp án, giải thích và validation theo loại câu. AI, nếu bổ sung sau, chỉ được tạo bản nháp để giáo viên duyệt.

### 8.4 Chế độ phân phối câu

- `same_set` là mặc định: mọi học sinh nhận cùng một phiên bản câu; thứ tự câu và thứ tự lựa chọn có thể đảo riêng, nhưng nội dung tương đương tuyệt đối.
- `equivalent_random` là mở rộng sau: mỗi học sinh nhận bộ khác nhau theo cùng blueprint; chỉ bật khi ngân hàng đủ lớn và có kiểm định độ khó.

Không random tùy ý tại thời điểm thi nếu điều đó làm học sinh nhận đề có độ khó khác nhau.

### 8.5 Quản lý sau phát hành

- Bản nháp có thể sửa/xóa nếu chưa phát hành.
- Bài đã phát hành không sửa trực tiếp question snapshot; cần tạo phiên bản mới hoặc hủy lịch có audit.
- Có thể đóng sớm bài kiểm tra; attempt active được tự nộp theo câu trả lời đã lưu.
- Không xóa kết quả đã nộp. Khi có sự cố, giáo viên/admin `invalidate` attempt và có thể cấp lượt làm lại; mọi thao tác có lý do và audit.
- Bài hết hạn có thể archive khỏi danh sách thường ngày nhưng lịch sử lớp vẫn giữ.

## 9. Ma trận câu hỏi và random hóa

### 9.1 Blueprint tự luyện chuẩn

`self-practice-standard-10-v1` yêu cầu đúng 10 câu và hướng tới phân bố:

- 3 câu nhận biết/cấu trúc.
- 5 câu công thức/tính toán.
- 2 câu vận dụng/suy luận.
- Độ khó mục tiêu: 3 dễ, 5 vừa, 2 khó.

Đây là mục tiêu blueprint, không phải lý do để đưa câu kém chất lượng vào đề. Mỗi ngân hàng chủ đề phải được kiểm định đủ coverage trước khi bật trong catalog.

### 9.2 Quy tắc lựa chọn

- Không có hai question ID giống nhau trong cùng session.
- Bài kiểm tra cấu hình dùng `classroom-exam-configurable-v2`; số câu, mức độ khó yêu cầu và danh sách hình được khóa cùng definition version.
- Đề nhiều hình chỉ lấy nội dung thuộc đúng grade của lớp và cân bằng số câu giữa các hình trong khả năng của từng kho.
- Không để hai câu chỉ khác số nhưng cùng kiểm tra đúng một thao tác đứng cạnh nhau nếu có lựa chọn khác.
- Ưu tiên tránh các câu học sinh vừa gặp trong vài lượt gần nhất.
- Đảo lựa chọn không được làm sai câu có đáp án “Tất cả đáp án trên” hoặc nội dung phụ thuộc vị trí; các câu này phải được chuẩn hóa trước.
- Matching phải random vế lựa chọn nhưng giữ snapshot để chấm nhất quán.
- Nếu không tạo đủ đúng số câu theo blueprint, server trả trạng thái “chủ đề đang được bổ sung” thay vì âm thầm giảm còn ít câu.

### 9.3 Phiên bản nội dung

Mỗi question snapshot lưu tối thiểu:

- question stable ID và revision/provenance.
- type, topic, skill, difficulty.
- prompt, options, answer, hint, explanation.
- blueprint version và selection seed/metadata cần đối soát.

Public DTO loại bỏ `answer`, `explanation` và mọi trường có thể suy ra đáp án cho đến khi được phép xem kết quả.

## 10. Mô hình dữ liệu đích

Tên dưới đây là contract logic; migration cụ thể được viết trong giai đoạn implementation.

### 10.1 assessment_definitions

Đại diện cho đề do teacher/admin soạn:

| Trường | Ý nghĩa |
|---|---|
| id | UUID |
| owner_teacher_id | Giáo viên sở hữu nội dung; admin hỗ trợ vẫn phải chọn owner hoặc phạm vi hệ thống rõ ràng |
| created_by | Actor thực tế, bất biến |
| title, instructions | Nội dung hiển thị |
| grade_level | 7, 8 hoặc 9 |
| status | draft, published, archived |
| current_version_id | Phiên bản đang dùng |
| created_at, updated_at | Audit thời gian |

### 10.2 assessment_definition_versions

| Trường | Ý nghĩa |
|---|---|
| id | UUID |
| definition_id | FK assessment_definitions |
| version | Số tăng dần |
| blueprint_version | Phiên bản ma trận |
| shape_key | Hình đại diện đầu tiên, giữ tương thích với session/báo cáo cũ |
| shape_keys | JSON danh sách các hình được chọn cho đề |
| difficulty | Mức độ khó tổng thể: easy, medium hoặc hard |
| question_snapshot | JSON bất biến sau publish |
| question_count | Số câu đã kiểm |
| checksum | Phát hiện thay đổi ngoài luồng |
| published_by, published_at | Actor và thời điểm khóa phiên bản |

Unique `definition_id + version`. Không update snapshot sau khi published.

### 10.3 classroom_exams

| Trường | Ý nghĩa |
|---|---|
| id | UUID |
| classroom_id | Lớp được giao |
| definition_version_id | Phiên bản đề bất biến |
| created_by | Actor thực tế |
| open_at, close_at | Cửa sổ vào thi |
| duration_seconds | Thời lượng một lượt |
| attempt_limit | Mặc định 1 |
| result_release_mode | manual_after_close hoặc automatic_after_close |
| result_detail_level | score_only hoặc full_review |
| delivery_mode | same_set hoặc equivalent_random |
| status | draft, scheduled, open, closed, results_published, archived |
| published_at, closed_at, results_published_at | Mốc vòng đời |

`close_at > open_at`, `duration_seconds > 0`, `attempt_limit >= 1`. Classroom và academic year phải active khi phát hành.

### 10.4 classroom_exam_participants

Roster được chốt khi bài chuyển sang `open`, không tính lại bằng membership hiện tại khi xem báo cáo:

| Trường | Ý nghĩa |
|---|---|
| classroom_exam_id, student_id | Identity của người dự kiến tham gia |
| membership_id | Membership dùng để đưa học sinh vào roster |
| status | eligible, withdrawn, exempted |
| added_by, added_at | Nguồn bổ sung thủ công nếu có |
| status_reason, updated_at | Lý do thay đổi có audit |

- Trước giờ mở, danh sách dự kiến có thể phản ánh membership active hiện tại.
- Tại giờ mở, server/Cron tạo snapshot participant bất biến làm mẫu số báo cáo.
- Học sinh vào lớp sau khi roster đã chốt chỉ được thêm bằng thao tác rõ ràng của teacher/admin.
- Nếu học sinh chuyển lớp sau khi đã bắt đầu, attempt hiện tại vẫn được hoàn tất và giữ attribution cũ.
- Nếu chuyển lớp trước khi bắt đầu, mutation chuyển lớp phải cập nhật participant thay vì để quyền truy cập mơ hồ.

### 10.5 assessment_sessions mở rộng

Bổ sung hoặc chuẩn hóa:

- `source`: thêm `self_practice`, `classroom_exam`.
- `assessment_unit_key`: identity do server tạo để tính metric.
- `definition_version_id`, `classroom_exam_id`: nullable ngoài exam.
- `started_at`, `deadline_at`: deadline null cho self-practice.
- `status`: active, submitted, auto_submitted, abandoned, expired, invalidated.
- `attempt_number` và `idempotency_key`.
- `question_snapshot` tiếp tục là dữ liệu chấm chuẩn.
- Snapshot attribution teacher/classroom/academic year tại thời điểm bắt đầu.

`expires_at` cố định 2 giờ hiện tại không còn là contract chung. Nó được thay bằng deadline theo source; self-practice không bị từ chối nộp chỉ vì đã học lâu.

### 10.6 assessment_session_drafts

| Trường | Ý nghĩa |
|---|---|
| session_id | PK/FK assessment_sessions |
| answers | JSON câu trả lời đang làm |
| current_question_id | Vị trí resume |
| answered_count | Phục vụ danh sách/resume |
| revision | Optimistic concurrency |
| updated_at | Thời điểm server lưu gần nhất |

Draft không phải submission, không tính điểm và không xuất hiện trong báo cáo kết quả. Khi submit thành công, draft được khóa hoặc xóa trong cùng transaction.

### 10.7 student_submissions mở rộng

Bổ sung:

- `assessment_unit_key`.
- `definition_version_id`, `classroom_exam_id`.
- `submission_reason`: manual, timeout, exam_closed, recovered.
- `result_release_state`: hidden, score_only, full_review.
- attribution snapshot tiếp tục copy nguyên từ session.

Không cho client gửi score, weak topic, attribution hoặc release state.

## 11. Vòng đời và state machine

### 11.1 Self-practice session

```text
active -> submitted
   |
   +-> abandoned
   +-> invalidated
```

Không có `expired` vì thời gian làm bài. Khi học sinh chủ động tạo đề mới, session cũ chuyển `abandoned` sau xác nhận và không tạo submission.

### 11.2 Classroom exam

```text
draft -> scheduled -> open -> closed -> results_published -> archived
          |           |       |
          +-----------+-------+-> cancelled (khi chưa có submission hợp lệ)
```

`open` có thể được suy ra từ thời gian nhưng vẫn cần transition server/audit để vận hành rõ. Cron là lớp bảo đảm, request-time reconciliation vẫn phải tự sửa trạng thái nếu cron chạy chậm.

### 11.3 Exam attempt

```text
active -> submitted
   |     -> auto_submitted
   |     -> invalidated
   +---- -> expired_without_answer
```

- `expired_without_answer` chỉ khi không có đáp án nào được lưu; báo cáo hiển thị “Đã vào nhưng chưa làm”, không tự coi là 0 điểm.
- Học sinh chưa từng bắt đầu attempt được ghi “Không tham gia”, không tạo submission 0 điểm.
- `invalidated` không tham gia điểm trung bình nhưng vẫn có audit.

## 12. API contract đề xuất

### 12.1 Student self-practice

| Method/path | Mục đích |
|---|---|
| GET `/api/student/practice/catalog` | Chủ đề được phép, readiness và gợi ý |
| GET `/api/student/practice/active` | Lượt tự luyện đang làm |
| POST `/api/student/assessment-sessions` | Tạo session với source self_practice |
| GET `/api/student/assessment-sessions/[id]` | Resume public questions, draft và server time |
| PUT `/api/student/assessment-sessions/[id]/draft` | Autosave có revision |
| POST `/api/student/assessment-sessions/[id]/submit` | Chấm và ghi submission idempotent |
| POST `/api/student/assessment-sessions/[id]/abandon` | Bỏ lượt cũ sau xác nhận |
| GET `/api/student/practice/history` | Phân trang lịch sử tự luyện |

API `/api/student/submissions` hiện tại được giữ bằng compatibility adapter trong lúc Lesson Player chuyển sang route submit mới.

### 12.2 Student exams

| Method/path | Mục đích |
|---|---|
| GET `/api/student/exams` | Danh sách bài theo lớp, trạng thái server |
| GET `/api/student/exams/[id]` | Thông tin trước khi bắt đầu hoặc kết quả được phép xem |
| POST `/api/student/exams/[id]/start` | Kiểm window/membership/attempt limit và tạo/resume attempt |
| POST `/api/student/exams/[id]/submit` | Nộp thủ công |

Start response luôn trả `serverNow`, `startedAt`, `deadlineAt`, attempt status và public questions. Request lặp với cùng idempotency key trả lại attempt hiện có.

### 12.3 Management exams

| Method/path | Mục đích |
|---|---|
| GET/POST `/api/management/classrooms/[id]/exams` | Danh sách và tạo draft trong own scope |
| GET/PATCH `/api/management/classrooms/[id]/exams/[examId]` | Xem/sửa draft hoặc cấu hình được phép |
| POST `.../[examId]/preview` | Tạo bản xem trước server-side |
| POST `.../[examId]/publish` | Validate, khóa definition version và lên lịch |
| POST `.../[examId]/close` | Đóng sớm và finalize attempt |
| POST `.../[examId]/publish-results` | Công bố theo policy |
| GET `.../[examId]/results` | Status, coverage, phân bố và drill-down |
| POST `.../[examId]/attempts/[attemptId]/invalidate` | Hủy kết quả có lý do/audit |
| POST `.../[examId]/students/[studentId]/grant-retake` | Cấp lượt bổ sung có audit |

Mọi endpoint danh sách hỗ trợ server pagination. Resource ngoài ownership của teacher trả 404.

## 13. RBAC và ownership

### Admin

- Xem và hỗ trợ mọi lớp.
- Tạo/sửa/phát hành bài kiểm tra cho lớp được chọn; actor vẫn là admin.
- Invalidate/cấp lượt lại theo policy và xem audit.
- Không làm bài dưới danh nghĩa học sinh.

### Teacher

- Chỉ quản lý bài kiểm tra của classroom mình đang sở hữu.
- Xem kết quả và tự luyện của học sinh mình đang quản lý.
- Không xem đề/kết quả của lớp giáo viên khác.
- Không sửa snapshot đề đã phát hành hoặc xóa submission.

### Student

- Chỉ tạo self-practice session cho chính mình.
- Chỉ vào exam của active primary classroom hiện tại và đúng đối tượng tại thời điểm start.
- Chỉ đọc session/submission của mình và chỉ xem lời giải theo release policy.
- Không gửi teacher/classroom/score/answer key trong request.

Quyền hiện tại dùng ownership hiện tại. Báo cáo lịch sử dùng attribution snapshot tại thời điểm session bắt đầu/nộp.

## 14. Chấm điểm và công bố kết quả

- Chấm điểm luôn dựa trên question snapshot của session.
- Nộp bài và đóng session nằm trong cùng transaction; unique session-submission chống nộp hai lần.
- Submit endpoint idempotent: request lặp trả kết quả đã tạo, không ghi thêm submission.
- Choice/matching chấm exact theo dữ liệu chuẩn hóa; blank dùng bộ normalize/toán học đã kiểm thử.
- Self-practice và lesson practice trả feedback đầy đủ ngay.
- Exam chỉ trả dữ liệu theo `result_release_state` được suy ra từ release mode, detail level và trạng thái công bố; API không gửi explanation rồi dựa vào CSS để ẩn.
- Nếu chấm lỗi, session vẫn active, draft vẫn còn và học sinh có thể thử nộp lại.
- Khi auto-submit lỗi tạm thời, job retry theo idempotency key; không chuyển học sinh thành “Không tham gia”.

## 15. Autosave, reload và sự cố kết nối

- Autosave dùng debounce khoảng 600-1000 ms sau thay đổi và flush khi chuyển câu/rời trang.
- Request mang `revision`; server từ chối bản lưu cũ bằng 409 và trả revision mới nhất.
- Client giữ local fallback theo session ID để phục hồi khi mạng chập chờn, nhưng server draft là nguồn chuẩn giữa nhiều thiết bị.
- Dữ liệu local được xóa sau submit/abandon và không chứa answer key.
- Exam hiển thị trạng thái lưu rõ ràng; không dùng toast liên tục.
- Khi reconnect sau deadline, server chốt attempt bằng draft nhận được trước deadline; payload gửi muộn không được dùng để thay đổi đáp án.
- Cloudflare Cron finalize exam hết hạn, nhưng mọi GET/start/submit liên quan cũng thực hiện reconciliation để hệ thống không phụ thuộc tuyệt đối vào cron.

## 16. Định nghĩa chỉ số và báo cáo

### 16.1 Assessment unit key

Server tạo key ổn định:

- `lesson_practice:<lessonKey>`
- `self_practice:<lessonKey>`
- `classroom_exam:<classroomExamId>`
- `teacher_exercise:<exerciseId>`
- `remediation:<lessonKey>:<topic>`

### 16.2 Điểm luyện tập trung bình

- Bao gồm `lesson_practice`, `self_practice` và `teacher_exercise` nếu bài đó là bài luyện.
- Với mỗi học sinh và mỗi assessment unit, chỉ lấy submission hợp lệ mới nhất.
- Tính trung bình các unit của học sinh, sau đó tính trung bình các học sinh; mỗi học sinh có trọng số bằng nhau.
- `remediation` không tạo thêm unit headline.
- `classroom_exam` không trộn vào “Điểm luyện tập trung bình”; hiển thị thành nhóm kết quả kiểm tra riêng.
- Mọi số trung bình kèm coverage, ví dụ `7,6/10 · 24/30 học sinh có dữ liệu`.

### 16.3 Báo cáo bài kiểm tra

Tối thiểu gồm:

- Sĩ số thuộc phạm vi tại lúc phát hành.
- Đã nộp, đang làm, không tham gia, attempt bị hủy.
- Điểm trung bình, trung vị và phân bố điểm của submission hợp lệ.
- Tỷ lệ đúng theo câu/kỹ năng để giáo viên biết phần cần ôn.
- Drill-down đến từng học sinh và attempt.

Không dùng một “điểm chất lượng lớp” mơ hồ. Không so sánh giáo viên/lớp công khai nếu coverage khác nhau.

## 17. Accessibility, responsive và trạng thái UI

- QA tối thiểu ở 320, 390, 768, 1024 và 1440 px.
- Touch target tối thiểu 44 x 44 px; bản đồ câu có tên truy cập đầy đủ.
- Focus chuyển đúng khi đổi câu, báo lỗi, mở dialog và chuyển sang màn tổng kết.
- Màu không phải tín hiệu duy nhất cho đúng/sai/đã trả lời.
- Công thức toán không bị xuống dòng sai nghĩa; có văn bản đọc được cho screen reader.
- Reduced motion không làm mất trạng thái.
- Skeleton giữ kích thước ổn định; không làm danh sách/đáp án nhảy loạn.
- Empty state phân biệt: chưa có chủ đề, chưa có bài kiểm tra, chưa có lịch sử và lỗi tải.
- Exam đang làm không khóa browser hoặc cản phím Back một cách thô; dùng cảnh báo mất ngữ cảnh và dựa vào autosave.

## 18. Bảo mật và toàn vẹn

- Public question DTO không chứa answer/explanation/checksum có thể suy ra đáp án.
- Mọi time/window/attempt limit/RBAC được kiểm tra server-side.
- Rate limit start, autosave và submit theo student/session.
- Validate tổng kích thước answers, loại câu và question IDs đúng snapshot.
- Không chấp nhận câu trả lời cho question ID không thuộc session.
- Log không ghi password, token, full answers hoặc dữ liệu trẻ em không cần thiết.
- Audit create/publish/close/result release/invalidate/grant-retake.
- Snapshot/checksum giúp phát hiện đề đã bị sửa ngoài luồng.
- Dữ liệu lịch sử tuân theo chính sách archive/privacy deletion hiện có.

## 19. Tương thích với hệ thống hiện tại

Có thể tái sử dụng:

- Các ngân hàng câu hỏi chuẩn của 9 bài học.
- `lessonAssessmentRegistry` và selector hiện có.
- Public question DTO và server grading.
- `assessment_sessions` + question snapshot.
- `student_submissions`, weak topics và attribution.
- Màn làm bài/tổng kết/xem lời giải/remediation hiện có.
- Learning record và báo cáo theo học sinh.

Đã triển khai tại local:

- `ExerciseSource` có `self_practice` và `classroom_exam`; session có unit key, attribution, deadline và idempotency key.
- Draft server-side, optimistic revision, resume và abandon cho tự luyện.
- `/practice` có catalog Khối 7-9, đúng 10 câu, lịch sử, làm lại và tái sử dụng trọn `PracticePanel`.
- `/exams` và `/exams/[examId]` có danh sách theo trạng thái, server timer, autosave, nộp sớm, tự nộp và resume.
- Classroom exam có definition/version snapshot, roster freeze, mặc định một lượt, ẩn kết quả và công bố `score_only` hoặc `full_review`.
- `Lớp học -> Chọn lớp -> Bài kiểm tra` cho phép cấu hình số câu, số phút, độ khó, một hoặc nhiều hình đúng khối; sau đó lên lịch, xem tiến độ, điểm từng học sinh và công bố kết quả.
- Navigation học sinh có `Vào thi` và `Luyện tập`; sidebar quản lý dùng nhãn nghiệp vụ `Bài kiểm tra` và `Tự luyện`, mỗi mục là một workspace độc lập và không tạo thêm menu `Kết quả học tập` chung chung.
- Migration `0017_assessment_practice_and_exams` và `0018_configurable_classroom_exams` đã rehearsal trên database rỗng; integration test kiểm chuỗi tạo đề nhiều hình -> làm bài -> ẩn điểm -> công bố -> xem lời giải.

Phần còn ở roadmap sau MVP:

- Wizard năm bước và xem trước/thay từng câu trước khi phát hành.
- Offline queue bền vữ khi mất mạng dài, cron finalize chủ động và production observability.
- Hủy đề, đóng sớm, invalidate attempt và cấp lượt làm lại có audit.
- Câu hỏi riêng của giáo viên và workflow duyệt/publish ngân hàng đề.

Không fork/copy thêm engine. Ba ngữ cảnh bài học, tự luyện và bài kiểm tra hiện cùng dùng `PracticePanel`, session DTO, grading và submission contract.

## 20. Test matrix tối thiểu

### Domain

- Selector luôn trả đúng 10 câu self-practice; selector exam trả đúng số câu cấu hình, không trùng ID, đúng grade và bám ma trận độ khó.
- Public DTO không rò đáp án.
- Deadline exam tính đúng khi bắt đầu muộn.
- State transition từ chối đường đi không hợp lệ.
- Latest-unit metrics không bị lệch bởi nhiều lượt làm.

### API/RBAC

- Student không mở exam lớp khác hoặc session của người khác.
- Teacher không xem/sửa exam lớp khác; admin support vẫn ghi đúng actor.
- Start/submit/autosave lặp không tạo attempt/submission trùng.
- Reload trả đúng draft và server time.
- Result API không rò lời giải trước công bố.
- Chuyển lớp sau khi bắt đầu không làm đổi attribution lịch sử.

### Timing và recovery

- Auto-submit đúng deadline.
- Cron chạy trễ vẫn được request-time reconciliation sửa đúng.
- Mạng mất rồi có lại không mất đáp án đã lưu trước deadline.
- Hai tab/thiết bị tạo conflict autosave rõ ràng.
- Lỗi grading không đóng session hoặc làm mất draft.

### UI

- Hoàn thành toàn bộ luồng bằng bàn phím và screen reader cơ bản.
- Không overflow ở các breakpoint QA.
- Action bar mobile không che lựa chọn cuối.
- Submit chưa đủ câu đưa học sinh đến đúng câu còn trống.
- Summary/review/remediation hoạt động giống nhau giữa lesson và self-practice.

## 21. Tiêu chí nghiệm thu

### Luyện tập tự do

- Học sinh vào được `/practice` từ navigation.
- Chọn một chủ đề và nhận đúng 10 câu đã được duyệt.
- Không có countdown hoặc deadline sư phạm.
- Reload/thoát vào lại không mất đáp án.
- Nộp một lần tạo đúng một submission và trả kết quả đầy đủ.
- Làm lượt mới tạo snapshot mới; lịch sử giữ mọi lượt.
- Profile, chi tiết học sinh và chi tiết lớp đọc được nguồn `Tự luyện`.

### Vào thi

- Teacher/admin tạo, xem trước, lên lịch và công bố đề trong đúng lớp.
- Student chỉ thấy bài của lớp mình và đúng trạng thái thời gian.
- Server kiểm soát thời gian, autosave và auto-submit.
- Không tham gia khác 0 điểm; invalidated không tính vào trung bình.
- Lời giải không lộ trước chính sách công bố.
- Kết quả drill-down đúng student/class/teacher attribution.

## 22. Thứ tự triển khai đề xuất

### Giai đoạn 0 - Khóa hợp đồng

- Duyệt tài liệu này, wording học sinh và ma trận câu hỏi.
- Viết domain types/state machine/test trước migration.

### Giai đoạn 1 - Nâng Assessment Engine

- Mở rộng source/unit key/session status/deadline.
- Thêm draft autosave, idempotent submit và attribution đầy đủ.
- Tách shared AssessmentPlayer khỏi container bài học.

### Giai đoạn 2 - Luyện tập tự do

- Xây catalog/chọn chủ đề, start/resume, lịch sử và kết quả.
- Tích hợp profile, student detail, class metrics.
- Nghiệm thu riêng desktop/tablet/mobile trước khi mở `Vào thi`.

### Giai đoạn 3 - Nền dữ liệu bài kiểm tra

- Tạo definition/version/classroom exam schema và repositories.
- Tạo wizard draft/preview/publish trong chi tiết lớp.

### Giai đoạn 4 - Student Vào thi

- Danh sách trạng thái, start/resume, server timer, autosave và submit.
- Thêm Cron finalize và recovery tests.

### Giai đoạn 5 - Kết quả và vận hành

- Công bố kết quả, class/student drill-down, invalidate/grant-retake và audit.
- UAT dữ liệu lớn, timezone Asia/Ho_Chi_Minh, accessibility và production observability.

Không triển khai hai trang bằng hai engine độc lập. `Luyện tập` là vertical slice đầu tiên để kiểm chứng Assessment Engine mở rộng; `Vào thi` được xây tiếp trên cùng contract sau khi slice này đạt test gate.

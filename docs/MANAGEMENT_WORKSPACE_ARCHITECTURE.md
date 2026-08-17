# Kiến trúc không gian quản trị và lớp học

**Trạng thái:** Đã khóa kiến trúc; baseline năm học, lớp, membership và workspace theo vai trò đang chạy production; analytics nâng cao tiếp tục theo roadmap
**Ngày chốt:** 2026-08-17
**Phạm vi:** Quản trị viên, giáo viên, lớp học, học sinh, bài giao, bài kiểm tra, kết quả và hoạt động
**Tài liệu quyết định:** docs/adr/0002-role-based-management-workspace-and-first-class-classrooms.md
**Hợp đồng kỹ thuật:** docs/MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md
**Migration và nghiệm thu:** docs/MANAGEMENT_MIGRATION_ACCEPTANCE_PLAN.md
**Đánh giá, tự luyện và bài kiểm tra:** docs/ASSESSMENT_EXAM_PRACTICE_ARCHITECTURE.md

> Tài liệu này là nguồn chuẩn về sản phẩm và UX. Hợp đồng domain/data/API và migration plan là nguồn chuẩn cho implementation. Các mục ghi "kiến trúc đích" hoặc analytics nâng cao vẫn là roadmap; baseline vận hành được xác nhận trong trạng thái tài liệu và checklist phát hành.

## 1. Mục tiêu

Không gian quản trị mới phải giúp:

- Quản trị viên nắm toàn cảnh hệ thống, quản lý giáo viên, học sinh, lớp và quá trình bàn giao.
- Giáo viên tổ chức học sinh thành các lớp như 8A, 8B, giao bài và nhận ra sớm nhóm cần hỗ trợ.
- Mỗi chỉ số có định nghĩa rõ, có thể đối chiếu đến dữ liệu gốc và không bị lệch khi học sinh làm bài nhiều lần.
- Lịch sử vẫn đúng sau khi đổi lớp, chuyển giáo viên, đổi tên lớp hoặc lưu trữ tài khoản.
- Giao diện gọn, chuyên nghiệp, phù hợp desktop, tablet và mobile; không biến thành một màn hình đầy thẻ thống kê.

## 2. Ngoài phạm vi của đợt này

- Không xây LMS tổng quát cho nhiều trường, nhiều cơ sở hoặc phụ huynh.
- Không xếp hạng công khai học sinh hay dùng một "điểm chất lượng" mơ hồ để đánh giá lớp/giáo viên.
- Không theo dõi chuột, cuộn trang, nội dung học sinh gõ dở dang hoặc các hành vi không cần thiết.
- Không tự động đưa ra kết luận sư phạm thay cho giáo viên.
- Không thay đổi hành trình bài học trong đợt kiến trúc quản trị này.

## 3. Nguyên tắc kiến trúc

1. **Tách không gian theo vai trò.** ManagementShell dành cho admin/teacher; StudentShell chỉ dành cho hành trình học.
2. **Lớp học là thực thể nghiệp vụ cấp một.** Lớp có năm học, khối, giáo viên chủ nhiệm, thành viên, bài giao, kết quả và vòng đời riêng.
3. **Quyền được kiểm tra ở server.** Ẩn nút ở giao diện không thay cho kiểm tra ownership/RBAC tại API và use case.
4. **Báo cáo phải truy vết được.** Số tổng hợp phải drill-down đến lớp, học sinh và lần nộp bài tạo ra số liệu đó.
5. **Bảo toàn lịch sử.** Chuyển lớp/chuyển giáo viên đóng membership cũ thay vì xóa quan hệ cũ.
6. **Tối thiểu hóa dữ liệu trẻ em.** Chỉ thu thập sự kiện cần cho vận hành và hỗ trợ học tập.
7. **Tính toán ở server.** Lọc, sắp xếp, phân trang và tổng hợp không tải toàn bộ dữ liệu về trình duyệt.

## 4. Mô hình sở hữu

    Admin
      -> quản lý nhiều Teacher
           -> sở hữu nhiều Classroom theo năm học
                -> có nhiều Student membership
                -> có nhiều Assignment
                     -> có Assessment session và Submission
                -> có nhiều Classroom exam
                     -> có Participant, Assessment session và Submission

- teacher_code gồm 4 chữ số, dùng để học sinh đăng ký đúng giáo viên phụ trách. Đây không phải mã lớp.
- Sau khi mã giáo viên hợp lệ, form đăng ký tải danh sách lớp active đang mở nhận học sinh của giáo viên đó.
- Nếu danh sách có lớp, học sinh bắt buộc chọn một lớp; tài khoản và membership lớp được tạo trong cùng transaction.
- Nếu giáo viên chưa có lớp nào đang mở, học sinh vẫn được tạo tài khoản và xuất hiện trong nhóm "Chưa xếp lớp" để giáo viên phân lớp sau.
- Giáo viên tạo lớp, ví dụ 8A, chọn khối 8, năm học 2026-2027, rồi xếp học sinh vào lớp.
- MVP chỉ cho một học sinh có **một lớp chính đang hoạt động trong cùng một năm học**. Membership mang academic year riêng để SQLite/Turso có thể bảo vệ bằng partial unique index.
- Mã tham gia lớp cũ nằm ngoài MVP mới. Cột legacy có thể được giữ trong migration nhưng không hiện trong UI/API đăng ký; học sinh dùng teacher code và dropdown lớp.

## 5. Điều hướng và route đích

### 5.1 Menu quản trị viên

1. Tổng quan
2. Lớp học
3. Giáo viên
4. Học sinh
5. Vào thi
6. Luyện tập
7. Thiết lập

### 5.2 Menu giáo viên

1. Tổng quan
2. Lớp học
3. Học sinh
4. Vào thi
5. Luyện tập
6. Thiết lập

### 5.3 Route

    /management/overview
    /management/teachers
    /management/teachers/[id]
    /management/students
    /management/students/[id]/overview
    /management/students/[id]/learning
    /management/students/[id]/account-history
    /management/exams
    /management/practice
    /management/classrooms
    /management/classrooms/[id]/overview
    /management/classrooms/[id]/students
    /management/classrooms/[id]/exams
    /management/classrooms/[id]/results
    /management/classrooms/[id]/settings
    /management/settings

- /management chuyển hướng theo vai trò đến /management/overview.
- Route không có quyền phải fail closed ở server, không chỉ redirect bằng client.
- Teacher mở resource của giáo viên/lớp/học sinh ngoài ownership scope sẽ nhận 404; hành động mà vai trò teacher không được phép thực hiện sẽ nhận 403.
- Khu học vẫn mở cho admin/teacher để duyệt nội dung, nhưng không ghi progress hay submission của học sinh.
- Không tạo menu `Kết quả học tập` toàn cục. Kết quả lớp nằm trong chi tiết lớp; kết quả cá nhân và các lát cắt theo chủ đề nằm trong workspace học sinh.
- `Vào thi` là lối tắt theo dõi bài kiểm tra trên nhiều lớp và mở trực tiếp lát cắt `Theo kết quả kiểm tra`; tạo, lên lịch, chỉnh sửa và công bố đề vẫn nằm trong chi tiết lớp để giữ đúng ownership.
- `Luyện tập` là lối tắt theo dõi tự luyện trên nhiều lớp và mở trực tiếp lát cắt `Theo luyện tập`; không tạo thêm engine chấm điểm hoặc bảng dữ liệu luyện tập thứ hai.

## 6. Cấu trúc màn hình

### 6.1 ManagementShell

- Sidebar hẹp ở desktop; drawer có focus trap trên mobile.
- Header chỉ chứa breadcrumb, tên người dùng, vai trò và các tác vụ thực sự cần.
- Một khu nội dung chính; mỗi trang có một mục tiêu rõ.
- KPI dùng strip ngang 3-5 chỉ số, không tạo lưới thẻ lớn lặp lại.
- Danh sách dùng bảng trên desktop và hàng có cấu trúc trên mobile.
- Biểu đồ chỉ xuất hiện khi cần nhìn xu hướng/phân bố; luôn có nhãn, tooltip và bảng số liệu thay thế.

### 6.2 Tổng quan admin

Thứ tự ưu tiên:

1. Bộ lọc thời gian, năm học, khối, giáo viên và lớp.
2. KPI: giáo viên hoạt động, học sinh hoạt động, học sinh có hoạt động trong kỳ, lượt làm bài, điểm luyện tập trung bình.
3. Xu hướng theo thời gian: phiên hoạt động và lượt nộp bài.
4. Phân bố kết quả theo mức điểm, không xếp hạng học sinh công khai.
5. Bảng giáo viên/lớp cần chú ý, có lý do rõ ràng và nút drill-down.
6. Hoạt động quản trị gần đây lấy từ audit log.

Baseline tổng quan admin dùng tiêu đề gọn và dải năm KPI trên một hàng: giáo viên active, học sinh active, lớp active, điểm luyện tập trung bình và bài kiểm tra đã triển khai. Trên màn hình hẹp, dải KPI vuốt ngang thay vì ép chữ hoặc tạo nhiều hàng thẻ. Hai danh sách `Học sinh cần được hỗ trợ` và `Hoạt động 7 ngày gần đây` có bộ lọc giáo viên rồi đến lớp độc lập; mỗi danh sách hiển thị tối đa 10 học sinh trong phạm vi đang chọn. Bảng tổng hợp giáo viên hiển thị tối đa 10 dòng và tách số lớp, số học sinh, lượt luyện tập cùng điểm trung bình.

### 6.3 Tổng quan giáo viên

Thứ tự ưu tiên:

1. Lớp và học sinh đang quản lý.
2. Học sinh có hoạt động trong kỳ, lượt nộp bài, điểm trung bình.
3. Tiến độ theo lớp và theo chủ đề hình học.
4. Danh sách cần hỗ trợ: ít hoạt động, tiến độ đứng lâu, kết quả gần nhất thấp.
5. Bài kiểm tra sắp diễn ra, đang mở hoặc có học sinh chưa tham gia.
6. Mã giáo viên 4 số và thao tác sao chép nằm trong dải KPI tổng quan; không lặp lại ở danh sách học sinh.

Dải KPI giáo viên gồm bốn chỉ số trên một hàng: số lớp quản lý, tổng số học sinh quản lý, điểm luyện tập trung bình và số bài kiểm tra đã triển khai. Trên điện thoại, dải này giữ nguyên một hàng và cho phép vuốt ngang. Mã giáo viên nằm cùng hàng tiêu đề `Tổng quan vận hành`, căn về phía phải để giáo viên sao chép nhanh mà không chiếm một ô thống kê.

Hai danh sách `Học sinh cần được hỗ trợ` và `Hoạt động 7 ngày gần đây` có bộ lọc lớp độc lập, hiển thị tối đa 10 học sinh theo lớp đang chọn. Danh sách hoạt động chỉ lấy học sinh thực sự có hoạt động trong bảy ngày, không lấy các tài khoản cũ chỉ để đủ số dòng.

Trang chủ học sinh đọc lớp hiện tại từ primary membership active của năm học hiện tại và lấy giáo viên phụ trách từ owner hiện tại của lớp; nếu học sinh chưa được xếp lớp thì mới dùng `student_profiles.teacher_id`. Vì vậy, tên lớp, liên hệ giáo viên và bài được giao đổi đúng sau các luồng chuyển lớp/chuyển giáo viên. Dòng hoạt động gần đây của học sinh chỉ hiển thị luyện tập chính, không trộn remediation hoặc classroom exam vào điểm và lịch sử luyện tập.

### 6.4 Danh sách và trang chi tiết

- Danh sách giáo viên: xưng hô, họ tên, tên đăng nhập, mã giáo viên, số điện thoại, số lớp, số học sinh, hoạt động gần nhất, trạng thái, thao tác.
- Chi tiết giáo viên: tổng quan, các lớp, học sinh và lịch sử quản trị; kết quả drill-down qua lớp/học sinh tương ứng.
- Danh sách học sinh: họ tên, tên đăng nhập, giáo viên, lớp chính, tiến độ, lần nộp gần nhất, điểm gần nhất, trạng thái, thao tác.
- Chi tiết học sinh dùng ba vùng `Tổng quan / Học tập / Tài khoản và lịch sử`; phần Học tập chứa bài đã học, luyện trong bài, tự luyện, bài kiểm tra và các lần nộp.
- Danh sách lớp: tên lớp, khối, năm học, giáo viên, sĩ số, mức hoạt động, tiến độ, điểm trung bình và trạng thái.
- Chi tiết lớp dùng tab nội bộ `Tổng quan / Học sinh / Bài kiểm tra / Kết quả lớp / Thiết lập lớp`; không đẩy tất cả vào một trang.
- `Kết quả lớp` hợp nhất tiến độ bài học, luyện tập tự do và kết quả kiểm tra nhưng vẫn tách metric theo đúng ngữ cảnh, không trộn điểm thi vào điểm luyện tập.

### 6.5 Không gian Học sinh của quản trị viên và giáo viên

Menu `Học sinh` là một workspace theo dõi và hỗ trợ dùng chung cho admin/teacher, không tách thêm menu kết quả. Admin có phạm vi toàn hệ thống; teacher chỉ thấy học sinh, lớp, đề và lượt làm thuộc own scope. Giao diện có năm tab:

1. `Tất cả học sinh`: hiển thị họ tên, tên đăng nhập, lớp hiện tại, điểm luyện tập trung bình, kết quả kiểm tra và thao tác.
2. `Theo lớp`: nhóm lớp theo khối và tên, nhóm học sinh trong từng lớp chính hiện tại, có nhóm `Chưa xếp lớp`; cho phép xếp hạng theo điểm luyện tập hoặc sắp xếp theo họ tên. Ranking chỉ hiển thị nội bộ cho giáo viên, không công khai cho học sinh.
3. `Theo chủ đề`: chọn một hình khối và một lớp; mỗi hàng hiển thị tiến độ bài học, trạng thái hoàn thành, kết quả luyện tập trong chuỗi bài học, số lần luyện và hoạt động gần nhất của học sinh.
4. `Theo luyện tập`: chọn lớp; mỗi hàng hiển thị số lượt tự luyện, kết quả gần nhất, kết quả tốt nhất và thao tác xem toàn bộ lịch sử tự luyện theo hình khối/thời gian.
5. `Theo kết quả kiểm tra`: chọn một bài kiểm tra trong phạm vi được quản lý, sau đó xem danh sách thi, trạng thái tham gia, thời điểm và kết quả từng học sinh.

Hai nguồn luyện tập phải tách rõ: `Theo chủ đề` chỉ đọc `lesson_practice`, còn `Theo luyện tập` chỉ đọc `self_practice`. Không trộn `classroom_exam` hoặc `remediation` vào hai bảng này.

Section sidebar `Vào thi` và `Luyện tập` tái sử dụng chính workspace trên với tab khởi tạo tương ứng. Người dùng vẫn có thể chuyển giữa năm tab mà không tải một ứng dụng quản trị khác.

Nguyên tắc UI:

- Thanh tìm kiếm là một control gọn, luôn gắn với tab đang xem; bộ lọc chỉ xuất hiện khi có tác dụng trong ngữ cảnh đó.
- Bảng desktop chuyển thành các hàng có nhãn trên mobile, không bắt cuộn ngang cho tác vụ chính.
- Thao tác dùng icon có accessible name và tooltip; không dùng dãy nút chữ dài trong mỗi hàng.
- Học sinh active có thao tác `Chuyển lớp`; modal hiển thị lớp hiện tại và chỉ cho chọn lớp active cùng giáo viên phụ trách. Sau khi xác nhận, membership cũ được đóng và membership mới được tạo trong transaction.
- Điểm luyện tập và điểm kiểm tra luôn là hai cột/metric độc lập. `classroom_exam` không được tính vào điểm luyện tập trung bình.

Trong menu `Lớp học`, cột giáo viên phụ trách chỉ hiển thị cho admin. Teacher đã ở trong own scope nên bảng chỉ cần lớp, sĩ số, trạng thái đăng ký và các icon thao tác.

## 7. Luồng lớp học

### 7.1 Học sinh chọn lớp khi đăng ký

1. Học sinh nhập mã giáo viên và hệ thống xác nhận đúng giáo viên phụ trách.
2. Server chỉ trả danh sách lớp active, đúng năm học tuyển sinh và đang cho phép tự đăng ký của giáo viên đó.
3. Dropdown hiển thị tên lớp và khối; không trả sĩ số, danh sách học sinh, mã tham gia lớp hoặc dữ liệu quản trị.
4. Nếu có ít nhất một lớp, trường "Lớp" là bắt buộc. Nếu không có lớp, dropdown hiển thị thông báo "Giáo viên chưa mở lớp, em sẽ được xếp lớp sau" và form vẫn được nộp.
5. Server kiểm tra lại teacher code, classroom ownership và trạng thái lớp khi submit; không tin classroomId từ client.
6. Tạo user, student profile và membership có source self_registration trong cùng transaction.
7. Nếu lớp vừa bị đóng/lưu trữ trước lúc submit, hệ thống giữ nguyên dữ liệu form và yêu cầu học sinh chọn lại; không âm thầm xếp vào lớp khác.

Teacher code chỉ có 4 chữ số nên endpoint lấy lớp phải có rate limit và chống dò mã. Việc chọn lớp không thay thế quan hệ student_profiles.teacher_id; lớp được chọn bắt buộc thuộc chính giáo viên đã xác nhận.

### 7.2 Tạo lớp

1. Giáo viên chọn "Tạo lớp".
2. Nhập tên lớp, khối 7-9, năm học; mã lớp tùy chọn được hệ thống tạo.
3. Server kiểm tra tên lớp không trùng trong cùng giáo viên và năm học.
4. Lớp mới ở trạng thái active, chưa có học sinh và bài giao.

Admin tạo lớp trong chế độ hỗ trợ phải chọn một giáo viên active làm owner; tài khoản admin không trở thành giáo viên sở hữu lớp. Khối được lưu bằng trường riêng, không suy luận từ tên 8A/8B. Mỗi lớp có công tắc "Cho học sinh chọn khi đăng ký"; mặc định bật với lớp active của năm học hiện tại và có thể tắt khi lớp ngừng nhận học sinh.

### 7.3 Xếp học sinh

1. Giáo viên mở lớp và chọn "Thêm học sinh".
2. Danh sách chỉ gồm học sinh active của giáo viên đang ở "Chưa xếp lớp" trong năm học đó.
3. Có thể chọn nhiều học sinh; server xử lý trong transaction.
4. Nếu học sinh đang có lớp chính, đây là luồng "Chuyển lớp", cần xác nhận và đóng membership cũ.

Ngoài chi tiết lớp, thao tác `Chuyển lớp` cũng xuất hiện ở mỗi hàng học sinh trong workspace. Admin và teacher đều dùng cùng endpoint; teacher chỉ chọn được lớp mình sở hữu, admin chỉ chọn được lớp active thuộc đúng giáo viên đang phụ trách học sinh. Chuyển giáo viên và chuyển lớp là hai thao tác độc lập để tránh thay đổi ownership ngoài ý muốn.

### 7.4 Chuyển giáo viên

Admin dùng một wizard gồm:

1. Chọn giáo viên mới.
2. Chọn chuyển từng học sinh hay chuyển nguyên lớp.
3. Nếu chuyển học sinh riêng: chọn lớp đích hoặc để ở "Chưa xếp lớp".
4. Nếu chuyển nguyên lớp: chuyển ownership của lớp và các học sinh active trong lớp; nếu có ngoại lệ phải liệt kê trước khi xác nhận.
5. Transaction cập nhật ownership hiện tại, đóng/mở membership phù hợp và ghi audit metadata.

Học sinh đang thuộc giáo viên nhưng chưa xếp lớp phải xuất hiện thành một nhóm riêng trong wizard bàn giao; không được bỏ sót khi archive giáo viên.

### 7.5 Lưu trữ

- Lưu trữ học sinh: khóa đăng nhập, chuyển membership active thành ended với ended_at/end_reason; không xóa tiến độ và kết quả trong cửa sổ archive.
- Khôi phục học sinh: mặc định đưa về "Chưa xếp lớp"; nếu chọn lớp thì tạo membership row mới, không mở lại row lịch sử đã ended.
- Lưu trữ lớp: không nhận thành viên/bài giao mới; lịch sử và báo cáo cũ vẫn đọc được.
- Lưu trữ giáo viên có lớp/học sinh active: bắt buộc chọn giáo viên thay thế hoặc giải quyết tất cả ràng buộc trước khi hoàn tất.
- Khôi phục giáo viên chỉ mở lại tài khoản và teacher code; không tự lấy lại lớp/học sinh đã bàn giao.
- Xóa vĩnh viễn học sinh là thao tác đặc biệt của admin sau cửa sổ khôi phục: xóa toàn bộ person-level learning data; báo cáo lớp đã đóng chỉ giữ aggregate snapshot không có student row.

### 7.6 Kết thúc năm học

1. Giáo viên đóng bài giao còn mở và kiểm tra học sinh chưa hoàn thành.
2. Lớp cũ chuyển sang closed/read-only và tạo reporting snapshot; archive chỉ là bước ẩn khỏi danh sách mặc định về sau.
3. Giáo viên tạo lớp cho năm học mới và dùng luồng "Chuyển lên lớp" để chọn học sinh.
4. Hệ thống tạo membership mới; không tái sử dụng hoặc đổi năm học của lớp cũ.
5. Học sinh chưa được xếp cho năm mới nằm ở "Chưa xếp lớp"; lịch sử lớp cũ vẫn xem được theo bộ lọc năm học.

### 7.7 Vòng đời bài giao

- draft: giáo viên đang soạn, học sinh chưa thấy.
- published: học sinh trong lớp được quyền làm.
- closed: không nhận lượt mới, vẫn xem được kết quả.
- archived: ẩn khỏi công việc thường ngày, lịch sử vẫn đọc được.

Đổi lớp sau khi bài đã giao không được sửa dữ liệu của lượt nộp cũ. Quyền làm lượt mới dựa trên membership active và trạng thái assignment tại thời điểm bắt đầu assessment.

## 8. Ma trận quyền

| Hành động | Admin | Teacher | Student |
|---|---:|---:|---:|
| Xem tổng quan toàn hệ thống | Có | Không | Không |
| Xem dữ liệu giáo viên | Tất cả | Chỉ hồ sơ của mình | Không |
| Tạo/sửa/reset/lưu trữ giáo viên; xóa teacher chưa sử dụng | Có | Không | Không |
| Xem học sinh | Tất cả | Học sinh do mình phụ trách | Bản thân qua hồ sơ học tập |
| Tạo/sửa/reset/lưu trữ học sinh | Có | Học sinh do mình phụ trách | Không |
| Chuyển học sinh sang giáo viên chủ quản khác | Có | Không | Không |
| Tạo/sửa/lưu trữ lớp | Toàn hệ thống; tạo phải chọn owner teacher | Lớp do mình sở hữu | Không |
| Xếp/chuyển học sinh trong lớp | Tất cả | Trong phạm vi học sinh và lớp của mình | Không |
| Chọn lớp khi đăng ký | Không áp dụng | Cấu hình lớp được phép nhận | Lớp active của đúng giáo viên; bắt buộc nếu có lựa chọn |
| Tạo/giao bài | Có; created_by là admin, quyền quản lý theo owner lớp | Lớp do mình sở hữu | Không |
| Tạo/lên lịch/công bố bài kiểm tra | Có; phải chọn lớp và ghi actor thực tế | Lớp do mình sở hữu | Không |
| Xem kết quả | Tất cả | Học sinh/lớp của mình | Kết quả của mình |
| Xem lát cắt theo chủ đề/tự luyện | Tất cả | Học sinh/lớp của mình | Bản thân qua hồ sơ học tập |
| Xem audit log | Global audit | Chỉ resource history của lớp/học sinh mình quản lý | Không |

Admin có thể thực hiện nghiệp vụ thay giáo viên, nhưng mọi bản ghi phải lưu actorId thực tế; không giả mạo người tạo.

## 9. Định nghĩa chỉ số

| Chỉ số | Định nghĩa nguồn chuẩn |
|---|---|
| Giáo viên đang hoạt động | Tài khoản teacher active và mã giáo viên active tại cuối kỳ lọc |
| Học sinh đang hoạt động | Tài khoản student active; không đồng nghĩa với "có truy cập" |
| Học sinh có hoạt động | Có ít nhất một sự kiện học tập có ý nghĩa trong khoảng thời gian lọc |
| Lượt truy cập | Số phiên đã xác thực; phiên mới được tính sau 30 phút không hoạt động |
| Lượt làm bài | Số submission được server chấp nhận; assessment bắt đầu nhưng chưa nộp không tính |
| Điểm học sinh | Lấy lần nộp mới nhất của từng đơn vị bài/ngữ cảnh, sau đó tính trung bình các đơn vị |
| Điểm lớp | Tính điểm từng học sinh theo quy tắc trên, rồi trung bình các học sinh có dữ liệu; mỗi học sinh có trọng số bằng nhau |
| Tiến độ lớp | Trung bình tỷ lệ hoàn thành của học sinh active trên các bài thuộc khối/lớp đang lọc |
| Tỷ lệ hoàn thành | Số học sinh hoàn thành / số học sinh active được giao hoặc thuộc phạm vi tính; luôn hiện mẫu số |

"Đơn vị bài/ngữ cảnh" được khóa bằng assessment unit key: lesson practice, self-practice, assignment hoặc teacher exercise cụ thể. Điểm headline không tính self-assessment và không trộn remediation thành một bài độc lập; lượt remediation được hiển thị riêng. Classroom exam báo cáo thành nhóm kiểm tra riêng, không trộn vào điểm luyện tập trung bình. Mọi điểm trung bình phải kèm độ phủ, ví dụ "7,6/10 · 24/30 học sinh có dữ liệu", để tránh hiểu sai lớp chưa có đủ lượt làm.

### Nhóm "Cần hỗ trợ"

Mặc định đánh dấu bằng lý do cụ thể, không gom thành một điểm bí mật:

- Không có hoạt động học tập trong 7 ngày gần nhất.
- Bài đang học không tăng tiến độ trong 7 ngày.
- Điểm lần mới nhất dưới 5/10.
- Có từ hai lần gần nhất cùng yếu một nhóm kiến thức.

Ngưỡng phải cấu hình được về sau. UI không dùng nhãn mang tính phán xét và không gửi thông báo tự động nếu giáo viên chưa duyệt.

## 10. Mô hình dữ liệu đích

### 10.1 academic_years

- label, start/end time, status planning/active/closed/archived.
- registration_open; tối đa một năm học được mở đăng ký.
- Chỉ admin chuyển trạng thái.

### 10.2 classrooms

Bổ sung:

- academic_year_id.
- current_teacher_id và ownership history riêng.
- grade_level: 7, 8 hoặc 9.
- updated_at, archived_at.
- enrollment_open: có hiển thị lớp trong đăng ký công khai hay không.
- status planning/active/closed/archived.
- Unique nghiệp vụ cho current_teacher_id + academic_year_id + normalized_name khi chưa archived.

### 10.3 classroom_teacher_assignments

- Lưu từng ownership period với started_at, ended_at, changed_by và reason.
- Mỗi classroom chỉ có một ownership period đang mở.

### 10.4 classroom_memberships

Thay thế vai trò classroom_students bằng bản ghi có vòng đời:

- academic_year_id được denormalize có kiểm tra với classroom.
- status: active hoặc ended.
- joined_at, ended_at.
- end_reason bắt buộc khi ended.
- added_by và membership_source.
- is_primary cho khả năng mở rộng sau MVP.
- Không xóa bản ghi khi chuyển lớp/chuyển giáo viên.

membership_source tối thiểu gồm self_registration, teacher_assignment, admin_assignment, transfer và academic_year_rollover.

Ràng buộc MVP: một student chỉ có một membership active + primary trong một năm học. Học sinh quay lại cùng lớp tạo row mới.

### 10.5 assessment_sessions và student_submissions

Bổ sung snapshot bất biến tại thời điểm assessment bắt đầu, rồi copy sang submission:

- teacher_id_at_start/submission.
- classroom_id_at_start/submission, nullable khi Unassigned self-study.
- academic_year_id_at_start/submission.
- attribution_source.

Báo cáo lịch sử dùng snapshot, không suy ra từ student_profiles.teacher_id hoặc membership hiện tại.

### 10.6 assignments

Chuẩn hóa trạng thái draft, published, closed, archived; tách created_by bất biến khỏi owner hiện tại của lớp. Assignment tham chiếu lesson/content revision đã phát hành.

Classroom exam không mở rộng từ assignment. Definition/version, lịch thi, participant roster, thời gian server và result release policy dùng contract riêng tại `docs/ASSESSMENT_EXAM_PRACTICE_ARCHITECTURE.md`.

### 10.7 Hoạt động, tiến độ và reporting snapshot

Tạo bảng/session aggregate tối thiểu cho:

- đăng nhập/phiên đã xác thực;
- mở bài học;
- hoàn thành bước;
- bắt đầu bài đánh giá;
- nộp bài thành công.

student_lesson_progress tiếp tục làm current resume state; historical report dùng event-time attribution. Khi lớp/năm học đóng, tạo aggregate snapshot không chứa student row để báo cáo kỳ cũ không đổi sau privacy purge.

Không lưu tọa độ chuột, heatmap, nội dung nhập chưa nộp, contact hay dữ liệu thiết bị chi tiết. Person-level event giữ tối đa 12 tháng; operational aggregate và audit theo contract chi tiết, đồng bộ pháp lý trước production.

Schema, index, foreign key, state machine và deletion workflow đầy đủ nằm tại docs/MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md.

## 11. API và truy vấn

- Tách endpoint theo resource/use case; không dùng một overview payload lớn cho mọi màn hình.
- Endpoint đăng ký lấy lớp bằng teacher code chỉ trả public DTO tối thiểu, có rate limit; submit phải xác thực lại lớp thuộc giáo viên và đang mở.
- Danh sách bắt buộc hỗ trợ server-side page, pageSize, search, status, teacherId, classroomId, grade, academicYear và sort.
- Dashboard dùng endpoint aggregate riêng, trả cả value, numerator, denominator và period khi phù hợp.
- Mutation quan trọng dùng transaction, idempotency khi có nguy cơ bấm lặp và audit event.
- Export dữ liệu, nếu thêm sau, phải theo đúng scope quyền và ẩn thông tin nhạy cảm không cần thiết.
- API contract có test cho admin, owner teacher, non-owner teacher, student và tài khoản archived.
- Resource ngoài scope của teacher trả 404; vai trò không có loại quyền đó trả 403.
- `GET /api/management/exams` trả danh sách bài kiểm tra thuộc own scope kèm classroom, trạng thái, participant/submission count và điểm trung bình; UI dùng `classroomId` + `examId` để drill-down qua endpoint chi tiết hiện có.
- Overview student DTO trả hai summary riêng: practice và classroom exam. Cả hai đều lấy lần nộp hợp lệ mới nhất của từng assessment unit trước khi tính trung bình.

## 12. Trạng thái giao diện bắt buộc

Mỗi trang và mutation cần có:

- loading/skeleton không làm nhảy layout;
- empty state nói rõ vì sao rỗng và hành động tiếp theo;
- zero-data khác zero-value;
- lỗi có thể thử lại, không làm mất bộ lọc/form;
- thành công có feedback ngắn, không dùng alert gây gián đoạn;
- xác nhận hai tầng cho chuyển ownership, lưu trữ và xóa vĩnh viễn;
- breadcrumb và nút quay lại giữ nguyên bộ lọc/trang trước.

## 13. Responsive và accessibility

- Breakpoint theo nội dung, không theo tên thiết bị; mục tiêu QA tối thiểu: 320, 390, 768, 1024 và 1440 px.
- Bảng trên mobile chuyển thành hàng thông tin có nhãn, không ép bảng rộng cuộn ngang cho tác vụ chính.
- Touch target tối thiểu 44 x 44 px; focus visible; thứ tự tab hợp lý.
- Dialog/drawer có focus trap, đóng bằng Escape và trả focus về nút mở.
- Biểu đồ không chỉ dùng màu; có chú thích và phiên bản bảng/văn bản cho screen reader.
- Hỗ trợ prefers-reduced-motion; animation không được che thông tin hoặc chặn thao tác.

## 14. Lộ trình triển khai và cổng nghiệm thu

### Giai đoạn 0 - Dữ liệu và hợp đồng

- Domain/data/API contract đã khóa; triển khai additive schema, domain tests và repositories.
- Viết migration backfill an toàn cho classroom/membership/submission snapshot.
- Gate: rehearsal/restore, verification V1-V7, rollback và contract test đạt theo docs/MANAGEMENT_MIGRATION_ACCEPTANCE_PLAN.md.

### Giai đoạn 1 - Nền tảng ManagementShell

- Tạo shell, navigation theo role, route guard, shared filter state và component bảng.
- Gate: keyboard, mobile, route permission và visual regression đạt.

### Giai đoạn 2 - Lớp học và học sinh

- CRUD/archive lớp, "Chưa xếp lớp", xếp/chuyển học sinh, chi tiết lớp.
- Gate: transaction, race condition, ownership, empty/error states và audit đạt.

### Giai đoạn 3 - Giáo viên và bàn giao

- Danh sách/chi tiết giáo viên, chuyển học sinh, chuyển nguyên lớp, archive/restore.
- Gate: không mất lịch sử và không để lại ownership mồ côi.

### Giai đoạn 4 - Bài kiểm tra và hiệu quả học tập

- Quản lý bài kiểm tra trong từng lớp, kết quả lớp/học sinh và drill-down đến submission; tự luyện dùng Assessment Engine chung theo tài liệu đánh giá riêng.
- Gate: metric đối chiếu đúng với dữ liệu mẫu và quy tắc "lần mới nhất".

### Giai đoạn 5 - Tổng quan và activity analytics

- KPI, xu hướng, phân bố và danh sách cần hỗ trợ.
- Gate: privacy review, performance với dữ liệu lớn, zero-data và timezone Asia/Ho_Chi_Minh đạt.

### Giai đoạn 6 - Pilot

- Seed/tạo bộ dữ liệu QA lớn, UAT theo vai trò, backup/restore drill và theo dõi lỗi.
- Gate: admin và giáo viên hoàn thành checklist vận hành mà không cần can thiệp DB.

## 15. Đánh giá hiện trạng và khoảng trống

| Hạng mục | Hiện trạng | Mức phù hợp | Việc còn thiếu trước khi coi là sẵn sàng |
|---|---|---:|---|
| Đăng nhập và RBAC | Đã có admin/teacher/student và server guard | Tốt | Mở rộng contract test theo route mới |
| Mã giáo viên 4 số | Đã có và gắn ownership học sinh | Tốt | Giữ tách biệt với mã lớp |
| Quản lý tài khoản | Tạo/sửa/reset/archive/restore/transfer đã có | Khá | Đưa vào trang riêng, pagination server, luồng bàn giao lớp |
| Audit tài khoản | Đã có admin_audit_events | Khá | Thêm audit cho lớp, membership, assignment và export |
| Classroom schema | Đã có academic year, primary membership, khối, vòng đời và ownership hiện tại | Tốt | Tiếp tục giữ verification khi scale dữ liệu |
| Classroom API | Tạo/list/sửa/đóng/lưu trữ, membership, move class và exam scope đã có | Khá | Bổ sung pagination server và bulk operation nâng cao |
| UI quản lý lớp | Đã có danh sách, chi tiết lớp, học sinh, tổng quan và bài kiểm tra | Khá | Bổ sung biểu đồ xu hướng và thao tác nâng cao |
| Báo cáo kết quả | Đã có progress/submission, learning record và workspace năm tab dùng chung cho admin/teacher | Khá | Snapshot attribution, class aggregate và phân tích theo câu/kỹ năng |
| Thống kê truy cập | Chưa có phiên/sự kiện đáng tin cậy | Chưa đạt | Tạo minimal activity/session model và privacy gate |
| Shell quản trị | `ManagementShell` theo vai trò, desktop/mobile nav và section riêng đã có | Tốt | Tiếp tục tách `LearningAdminDashboard` thành feature nhỏ hơn |
| Hiệu năng danh sách | Overview tải tập dữ liệu rộng, lọc/phân trang ở client | Chưa đạt khi scale | Query theo scope, aggregate và pagination ở server |
| Dữ liệu UAT | Đã có fixture và integration test cục bộ; dữ liệu production vẫn nhỏ | Một phần | Tạo bộ QA nhiều lớp/học sinh trước pilot thật |

## 16. Kết luận phù hợp vận hành

Kiến trúc đích này **phù hợp để vận hành hệ thống của cô Mai** nếu triển khai theo đúng thứ tự dữ liệu -> quyền -> nghiệp vụ lớp -> báo cáo -> giao diện tổng quan. Nền tảng hiện tại có thể tái sử dụng cho identity, assessment, progress và một phần classroom; không cần viết lại toàn bộ backend.

Các điều kiện P0 về academic year, membership invariant, ownership history, event-time attribution, privacy deletion, RBAC và migration/rollback đã được khóa trong hai implementation contract.

Trạng thái hiện tại:

- **Đã triển khai local:** baseline Management V2, chi tiết lớp, danh sách học sinh trong lớp, bài kiểm tra theo lớp, tiến độ nộp và công bố kết quả.
- **Đã kiểm thử:** migration rehearsal, typecheck, integration test Assessment/Exam, full test suite, production build và QA trực quan desktop/mobile.
- **Chưa phát hành trong đợt này:** chưa commit, push hoặc deploy; production cần bật đúng các flag Management V2 và chạy migration 0017 trước cutover.
- **Roadmap:** analytics truy cập, biểu đồ xu hướng, pagination server quy mô lớn, exam invalidate/retake và production observability.

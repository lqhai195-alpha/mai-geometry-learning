# Đối chiếu 35 câu Word đã kiểm tra lại

Nguồn: `35 câu đã kiểm tra lại.docx` do chủ sở hữu cung cấp ngày 01/11/2026. Bộ trích lưu tại `data/teacher-docx-reviewed-2026-11-01.json`; mỗi ảnh nguồn có mã băm và đường dẫn phần nhúng trong Word. Các ghi chú đỏ cũ trong file chỉ là lịch sử kiểm tra, không được dùng thay nội dung câu đã sửa.

Đã duyệt thêm **33 câu**, nâng kho Word lên **467/469 câu published**. Hai mươi câu mới có hình dựng lại; đáp án, lời giải và loại/dạng dùng ở bài luyện lấy theo phiên bản đã hiệu đính. `square_pyramid-013` là câu nhận biết hình, nên phân loại vận hành là `elements` dù dòng tiêu đề trong Word ghi diện tích xung quanh. `cube-013` dùng đúng thứ tự nhãn như ảnh Word; câu dẫn được diễn đạt thành “các đỉnh ký hiệu như hình vẽ” để không áp đặt quy ước đánh số đỉnh khác hình nguồn.

Hai câu vẫn chờ sửa:

| Mã câu | Vấn đề cần xử lý |
| --- | --- |
| `cube-005` | Cả bốn mệnh đề đều đúng theo hình lập phương ABCD.MNPQ; yêu cầu chọn câu sai không có đáp án duy nhất. |
| `square_pyramid-014` | Chỉ có ba hình miếng bìa trong bản Word đã kiểm tra; chưa đủ bốn phương án A–D để đối chiếu đáp án C. |

Hai câu này vẫn hiện cho giáo viên/quản trị ở trạng thái cần hoàn thiện, kèm lý do, và không được chọn vào bài luyện. Dữ liệu bài luyện được seed bằng ID câu ổn định nên lần cập nhật sau sẽ sửa câu hiện có thay vì tạo bản sao.

Kiểm tra local: 462/462 bài kiểm thử, TypeScript và Next.js build đạt; database local có đúng 467 câu Word `published`, trong đó 33 câu trỏ tới file Word mới. Production chưa được seed hoặc deploy trong đợt này vì cổng phát hành yêu cầu biến môi trường Turso/R2 production chưa có trong phiên làm việc.

## Hiệu đính tiếp theo

Chủ sở hữu gửi ảnh sửa `cube-005`: phương án A đổi thành “Hình lập phương có 8 đường chéo AQ; CQ; DM; DB; AN; MB; BP; CN.” Theo hình ABCD.MNPQ, đây là các đường chéo mặt, còn khối lập phương chỉ có bốn đường chéo khối AP, BQ, CM, DN. Vì vậy A là mệnh đề sai duy nhất. Ảnh nguồn được lưu tại `data/teacher-docx-owner-corrections/cube-005-2026-11-02.png` với SHA-256 `852404c1f72ad0bafcd36fff1f7e6844fea7d14814042f7ec17913a9efa13cb0`.

Chủ sở hữu xác nhận `square_pyramid-014` dùng đúng ba hình A, B, C và đáp án C như file Word. Ảnh phục vụ bài luyện ghép từ ba hình Word, không thêm phương án D. Cả hai câu được duyệt với mã ổn định cũ, nâng danh sách lên **469/469 câu Word published**. Các đoạn phía trên ghi lại trạng thái trước lần xác nhận này.

Đã seed database local và kiểm tra hai bản ghi: `cube-005` có bốn phương án, đáp án A mới; `square_pyramid-014` có đúng ba phương án, đáp án C. TypeScript, 463/463 test và Next.js build đạt. Production tiếp tục chờ cấu hình Turso/R2 và cổng phát hành đạt trước khi seed hoặc deploy.

## Phát hành production 02/11/2026

Đã xuất snapshot Turso trước khi seed tại `.local-data/release-2026-11-02/mai-geometry-production-before-teacher-docx.db` (`PRAGMA integrity_check = ok`). Sau seed, Turso production có đúng **469 câu Word `published` với 469 ID khác nhau**; tổng bảng `exercise_bank` là 2.269 câu. `teacher-20261028-cube-005` có bốn phương án và đáp án A; `teacher-20261028-square_pyramid-014` có ba phương án và đáp án C.

Worker production version `fbaff9c7-501e-4b41-9baa-70430faaf39e` đã deploy. Cổng phát hành kiểm tra cấu hình công khai và sự hiện diện của các secret runtime trực tiếp trên Cloudflare, vì giá trị secret không thể đọc lại từ Wrangler. TypeScript, 464/464 test và OpenNext build đạt. Trên `https://hinhhoc3d.pages.dev`, `BUILD_ID` khớp bản build, trang chủ và `/api/auth/me` trả `200`, API học sinh chưa đăng nhập trả `401`, hai ảnh của `cube-005` và `square_pyramid-014` trả `200 image/png`.

## Phân loại kho đề 02/11/2026

Kho đề giáo viên và quản trị hiển thị, lọc theo `Hình khối → Loại → Dạng`. Tên dạng trên thẻ câu Word lấy từ dòng phân loại của từng câu khi đọc được; sáu nhãn bị cắt cụt trong Word và một nhãn nhầm hình khối dùng tên dạng chuẩn theo bộ đề. Nhãn lọc theo hình khối giữ đúng các nhóm diện tích xung quanh, diện tích toàn phần, diện tích mặt cầu và thể tích tương ứng. Các nhãn kỹ thuật như độ khó, hình minh họa và kiểu trắc nghiệm chuyển vào phần chi tiết. Trong tab đang dùng, 169 câu biên soạn trước đây không có nhãn nguồn Word được ghi rõ là chưa có loại/dạng theo đề Word, không tự gán nhãn giả.

`square_pyramid-013` nay lưu `teacherCategory=surface_area` theo dòng đỏ gốc, còn kỹ năng giải vẫn là `recognition`/`fundamentals`; cảnh báo về bất nhất giữa tiêu đề và nội dung được giữ trong phần đối chiếu. `square_pyramid-001` cũng có cảnh báo vì dòng đỏ ghi nhầm chóp tam giác đều trong bộ chóp tứ giác đều. Sau seed, 469/469 câu Word production khớp nhãn loại/dạng nguồn; nhóm chóp tứ giác đều, thông hiểu, diện tích có 11 câu. Snapshot trước cập nhật tại `.local-data/release-2026-11-02/mai-geometry-production-before-taxonomy.db` có `integrity_check = ok`.

TypeScript, 465/465 bài kiểm thử và OpenNext build đạt. Worker version `aa1ac8ec-825c-40d2-980d-4187ad4fdd09` đã triển khai. `BUILD_ID` trên Pages khớp bản build; trang chủ, API phiên và bundle quản trị trả `200`, trang quản trị chuyển tới đăng nhập và API kho đề chặn truy cập chưa đăng nhập đúng thiết kế.

# Ma trận triển khai feedback DOCX

Nguồn: 10 tài liệu trong `feedback/`, gồm 132 ảnh đã trích xuất và đối chiếu cục bộ.

Cập nhật nghiệm thu local: **26/08/2026**. Phạm vi triển khai trọng tâm là bài `rectangular_prism`, contract bài giảng revision 4 và luồng dữ liệu liên quan. Trạng thái “Đã xác minh local” có nghĩa là đã kiểm tra bằng browser, dữ liệu audit local và/hoặc test tự động; chưa thay thế nghiệm thu production.

| Nhóm yêu cầu | Nơi xử lý chính | Trạng thái |
|---|---|---|
| Tên sản phẩm, agenda học/luyện tập/kiểm tra | `MobileAppChrome`, `LearningDashboard` | Đã xác minh local: nhãn, hierarchy và điều hướng đúng |
| Bảy phần học đúng tên và thứ tự | `cubeLessonJourney.ts` | Đã xác minh local; adapter giữ tương thích dữ liệu tiến độ cũ |
| Thanh bảy phần không làm tràn trang, chữ đủ đọc | `globals.css`, hai Lesson Player | Đã xác minh local tại 320/375/768/1024/1440 px; carousel có chủ ý vẫn giữ affordance |
| Khám phá: bỏ thẻ tổng quan thừa | `LessonExploreOverview`, `CubeGeometryLab` | Thông tin được portal vào phiếu học tập, không còn thẻ nổi bên phải |
| Điều khiển Âm thanh → 3D → Xoay → Hiển thị | `CubeGeometryLab` | Đã đúng |
| Bỏ nhãn số đo a/b/c trên mô hình | `CubeGeometryLab` (`showDimensions=false`) | Đã đúng |
| Cạnh khuất nét đứt | `GeometryMesh` | Đã triển khai cơ chế hai pass; còn cần sign-off trực quan đủ nhiều góc camera |
| Hộp chữ nhật dùng `a`, `b`, `c`; `Sxq=2(a+b)c`; `Stp=2(ab+bc+ca)`; `V=abc` | curriculum registry và lesson players | Đã xác minh local ở nội dung, ví dụ, câu hỏi và mô hình |
| Bản triển khai sáu mặt rồi tách hai đáy | curriculum registry, `GeometryMesh` | Đã triển khai; còn cần sign-off trực quan đủ ba góc camera |
| Ghi nhớ công thức ngắn gọn, đúng ký hiệu và đơn vị | formula-memory content | Đã xác minh giao diện/nội dung local; audio còn chờ nghe duyệt thủ công |
| Ví dụ minh họa / Luyện tập là hai tab đồng cấp | `LessonExamplesPracticeTabs` | Đã xác minh local: ARIA tabs, Arrow/Home/End, deep link và một CTA duy nhất |
| Thực hành tạo hình khối cơ bản | `PracticalProjectPanel`, activity registry | Đã xác minh local: 6 bước hướng dẫn, không upload, không “tai dán”, server từ chối `basic_build` |
| Thực hành tạo sản phẩm thực tế | `PracticalProjectPanel`, activity registry | Đã xác minh local: 7 bước có ảnh riêng, chỉ dẫn sang mục 7, không nhúng form nộp |
| Sản phẩm sáng tạo của học sinh | practical API/service/storage, management UI | Đã xác minh local end-to-end: upload riêng tư, xem lại, giáo viên feedback và phân quyền quản trị |
| Giáo viên xem lớp, điểm và học sinh cần hỗ trợ | `LearningDashboard`, `ManagementShell`, dashboard repository | Đã có luồng; bổ sung tenant scope, invite một lần và kiểm thử quyền truy cập |

## Kết quả chạy nghiệm thu

- Hoàn thành toàn bộ 42 hạng mục ở mức code; 35 mục đã xác minh trực tiếp bằng browser local, 7 mục còn ở trạng thái triển khai do cần nghe duyệt audio hoặc sign-off trực quan 3D nhiều góc.
- Kiểm tra 7/7 phần bài học ở các viewport 320, 375, 768, 1024 và 1440 px: không có page-level horizontal overflow.
- Hoàn thành luồng học sinh thực tế: tiến độ 8/8, xem đủ 5 ví dụ, làm và nộp 10 câu luyện tập, upload sản phẩm mục 6 ở workspace mục 7.
- Hoàn thành luồng giáo viên/quản trị: xem đúng submission thuộc phạm vi, mở media riêng tư và gửi feedback; các test tích hợp bao phủ truy cập trái phép, xung đột phiên bản và retry upload.
- Evidence được lưu tại `artifacts/acceptance/local-implementation-2026-08-26/rectangular-prism/`.

## Phần chưa đóng nghiệm thu production

- Nghe duyệt toàn bộ narration/audio liên quan tới ký hiệu `c`, công thức và đơn vị.
- Review trực quan cạnh thấy/cạnh khuất và hoạt cảnh khai triển ở tối thiểu ba góc camera đại diện.
- Tối ưu bundle trang `/learn/[lessonKey]` và áp dụng cùng contract/evidence cho tám hình khối còn lại.

Các lỗi toán học khả nghi trong tài liệu nguồn không được sao chép tự động; nội dung công thức sử dụng registry đã kiểm thử của ứng dụng.

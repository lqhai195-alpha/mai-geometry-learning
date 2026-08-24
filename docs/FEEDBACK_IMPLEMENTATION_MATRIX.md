# Ma trận triển khai feedback DOCX

Nguồn: 10 tài liệu trong `feedback/`, gồm 132 ảnh đã trích xuất và đối chiếu cục bộ.

| Nhóm yêu cầu | Nơi xử lý chính | Trạng thái |
|---|---|---|
| Tên sản phẩm, agenda học/luyện tập/kiểm tra | `MobileAppChrome`, `LearningDashboard` | Đã có đúng nội dung; tiếp tục chuẩn hóa điều hướng nội bộ |
| Bảy phần học đúng tên và thứ tự | `cubeLessonJourney.ts` | Đã đồng bộ cho mọi hình khối |
| Thanh bảy phần không cuộn ngang, chữ đủ đọc | `globals.css`, hai Lesson Player | Tối ưu trong đợt này |
| Khám phá: bỏ thẻ tổng quan thừa | `LessonExploreOverview`, `CubeGeometryLab` | Thông tin được portal vào phiếu học tập, không còn thẻ nổi bên phải |
| Điều khiển Âm thanh → 3D → Xoay → Hiển thị | `CubeGeometryLab` | Đã đúng |
| Bỏ nhãn số đo a/b/c trên mô hình | `CubeGeometryLab` (`showDimensions=false`) | Đã đúng |
| Cạnh khuất nét đứt | `GeometryMesh` | Đã có cơ chế hai pass: nét đứt phía sau, nét liền phần nhìn thấy |
| Hộp chữ nhật dùng a, b, c; Sxq=2(a+b)c; V=abc | `prismLessonProfile.ts` | Đã đúng |
| Bản triển khai sáu mặt rồi tách hai đáy | `prismLessonProfile`, `GeometryMesh` | Nội dung và trạng thái 3D đã đúng |
| Ghi nhớ công thức ngắn gọn, đúng đơn vị | `PolyhedronSectionContent`, profile bài học | Đã đúng; typography được tăng |
| Ví dụ minh họa / Luyện tập là hai tab đồng cấp | `ExamplesPracticeTabs` | Đã đúng; tăng touch target và typography |
| Thực hành cơ bản không có thời gian, an toàn, nộp bài | `PracticalProjectPanel` | Tách trong đợt này |
| Nộp sản phẩm thuộc phần sản phẩm thực tế | `PracticalProjectPanel` | Tách trong đợt này |
| Giáo viên xem lớp, điểm và học sinh cần hỗ trợ | `LearningDashboard`, `ManagementShell`, dashboard repository | Đã có luồng; chuẩn hóa liên kết và khả năng đọc |

Các lỗi toán học khả nghi trong tài liệu nguồn không được sao chép tự động; nội dung công thức đang dùng registry đã kiểm thử của ứng dụng.

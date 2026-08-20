# Kiến trúc kho câu hỏi 1.800 câu

## 1. Quyết định kiến trúc

Kho câu hỏi đích gồm **1.800 câu**, chia đều cho 9 hình khối, mỗi hình **200 câu**. Kho này là nguồn dùng chung cho:

- Luyện tập trong chuỗi bài học của từng hình khối.
- Menu Luyện tập tự do của học sinh.
- Bài kiểm tra do giáo viên hoặc quản trị viên tổ chức.
- Luyện bù theo nhóm kiến thức học sinh còn yếu.

Không mở rộng bằng cách nhân bốn các câu hiện có hoặc chỉ thay số. Mỗi hình phải đạt đồng thời bốn loại cân bằng:

1. Độ khó.
2. Năng lực và nhóm kiến thức.
3. Hình thức trình bày, gồm chữ, SVG hình học, vật thể thực và hình kết hợp.
4. Bối cảnh, cách hỏi và lỗi sai cần chẩn đoán.

Các câu do AI soạn mới được xuất bản trực tiếp sau khi vượt qua toàn bộ cổng kiểm định tự động và kiểm tra trực quan nội bộ. Trong Kho đề của giáo viên và quản trị viên, các câu này tiếp tục có nhãn `AI` nhẹ ở góc phải. Giáo viên được xem và sử dụng; chỉ quản trị viên có thao tác xóa khỏi catalog.

## 2. Kết quả kiểm kê hiện trạng

### 2.1 Nguồn cô Mai

Chín PDF trong thư mục `Kho đề` có tổng cộng 60 trang, gồm:

- 18 ví dụ có lời giải.
- 227 câu trắc nghiệm và bài vận dụng có sẵn đáp án.
- Nhiều dạng hình: hình học có ký hiệu, hình khai triển, hình ghép, vật thể đời sống, công trình, đồ dùng và bài toán có kích thước.

Đây là nguồn ý tưởng và chuẩn đối chiếu quan trọng, nhưng không phải mọi câu đều có thể đưa nguyên trạng vào hệ thống. Một số câu cần sửa lỗi diễn đạt, đơn vị, dữ kiện, hình minh họa hoặc đáp án trước khi xuất bản.

### 2.2 Kho hiện tại

Hệ thống đang có 450 câu, đúng 50 câu cho mỗi hình:

| Hạng mục | Hiện tại |
|---|---:|
| Câu dễ | 180 |
| Câu trung bình | 180 |
| Câu khó | 90 |
| `choice` | 315 |
| `choice_blank` | 135 |
| Không có hình | 306 |
| Hình 3D tổng quát do hệ thống dựng | 101 |
| Hình bám theo đề nguồn | 43 |
| Trong đó vật thể tái tạo bằng ImageGen | 33 |
| Trong đó hình nguồn vẽ lại chính xác | 10 |
| Câu đang đánh dấu AI | 281 |

Điểm tốt cần giữ:

- Đã có ID ổn định, phân loại hình khối, độ khó, kỹ năng, nguồn và nhãn AI.
- Đã có hai dạng `choice` và `choice_blank`; cả hai đều dùng bốn phương án A/B/C/D.
- Đã có cơ chế tránh lấy hai câu cùng `variantFamilyId` trong một đề.
- Đã có snapshot câu hỏi khi học sinh làm bài, nên lịch sử kết quả không phụ thuộc nội dung catalog về sau.

Điểm chưa đủ cho quy mô 1.800 câu:

- Phân loại `topic` hiện còn quá rộng, chưa đủ để kết luận học sinh yếu chính xác ở phần nào.
- Nhiều câu trung bình là cùng một mẫu tính trực tiếp rồi thay số. Tùy hình, hiện có 7-15 câu mang cấu trúc lặp như vậy trong một kho 50 câu.
- Hình `shape-diagram` đang dùng mô hình tổng quát, chưa biểu diễn đúng dữ kiện riêng của từng câu.
- Mới có 33 câu dùng vật thể ảnh tái tạo, chưa phản ánh độ phong phú của 9 file nguồn.
- Lời giải mới giải thích đáp án đúng, chưa biết học sinh chọn sai vì nhầm bán kính với đường kính, thiếu mặt đáy, sai đơn vị hay sai hệ số.
- Script phát hành hiện xóa toàn bộ bảng rồi chèn lại. Cách này không phù hợp khi catalog lớn và cần quản trị phiên bản ổn định.

## 3. Ma trận bắt buộc cho mỗi hình khối

### 3.1 Phân bố độ khó

Mỗi hình có đúng:

- **80 câu dễ**.
- **80 câu trung bình**.
- **40 câu khó**.

Tỷ lệ 40% - 40% - 20% tương thích với luồng luyện tập 10 câu hiện tại là 4 dễ - 4 trung bình - 2 khó, đồng thời vẫn đủ câu khó để giáo viên tạo bài kiểm tra dài.

### 3.2 Phân bố theo năng lực

| Nhóm năng lực | Dễ | Trung bình | Khó | Tổng |
|---|---:|---:|---:|---:|
| Nhận diện hình và vật thể thực | 14 | 6 | 0 | 20 |
| Cấu tạo, ký hiệu và quan hệ hình học | 18 | 8 | 4 | 30 |
| Biểu diễn không gian: khai triển, mặt cắt, trục quay, hình chiếu | 10 | 10 | 5 | 25 |
| Hiểu và chọn công thức | 12 | 8 | 0 | 20 |
| Tính trực tiếp | 14 | 18 | 3 | 35 |
| Tính ngược đại lượng chưa biết | 4 | 11 | 10 | 25 |
| Đổi đơn vị, ước lượng và làm tròn | 4 | 9 | 2 | 15 |
| Vận dụng thực tế nhiều bước | 4 | 7 | 9 | 20 |
| So sánh, tỉ lệ, phát hiện và sửa sai | 0 | 3 | 7 | 10 |
| **Tổng** | **80** | **80** | **40** | **200** |

Ma trận này dùng chung ở tầng năng lực, nhưng nội dung chi tiết phải thay đổi theo đặc trưng của từng hình. Ví dụ hình cầu không có hình khai triển nên nhóm biểu diễn không gian sẽ dùng mặt cắt, đường tròn lớn, phép quay và hình ghép; hình nón có thêm hình quạt tròn; lăng trụ và hình hộp ưu tiên hình khai triển và quan hệ cạnh - mặt.

### 3.3 Phân bố loại câu

Mỗi hình có:

- **150 câu `choice`**.
- **50 câu `choice_blank`**.

Phân bố `choice_blank` theo độ khó là 15 dễ, 25 trung bình và 10 khó. `choice_blank` vẫn là trắc nghiệm A/B/C/D, học sinh không nhập chữ hoặc số. Prompt chỉ có đúng một vùng `[[blank]]`, giao diện vẽ vùng đó thành khoảng trống gạch chân rõ ràng.

### 3.4 Phân bố hình ảnh

Mỗi hình có đúng bốn nhóm trình bày:

| Kiểu trình bày | Số câu | Mục đích |
|---|---:|---|
| Chỉ chữ và công thức | 70 | Đọc hiểu, công thức, suy luận không phụ thuộc hình |
| SVG hình học chính xác | 80 | Ký hiệu, số đo, cạnh khuất, hình khai triển, mặt cắt, hình ghép |
| Vật thể thực tái tạo bằng ImageGen | 40 | Nhận diện và vận dụng trong đời sống |
| Hình kết hợp hoặc bảng so sánh nhiều hình | 10 | Chọn vật thể, đối chiếu mô hình - vật thật, phân tích nhiều phương án |
| **Tổng** | **200** | |

Các loại hình vẫn phải xuất hiện ở cả ba mức độ:

| Độ khó | Chỉ chữ | SVG | Vật thể thực | Hình kết hợp | Tổng |
|---|---:|---:|---:|---:|---:|
| Dễ | 25 | 25 | 25 | 5 | 80 |
| Trung bình | 25 | 40 | 11 | 4 | 80 |
| Khó | 20 | 15 | 4 | 1 | 40 |
| **Tổng** | **70** | **80** | **40** | **10** | **200** |

Yêu cầu tối thiểu cho tài sản hình ảnh của mỗi hình:

- Ít nhất 24 vật thể thực khác nhau; một vật thể không phục vụ quá hai câu nếu hai câu kiểm tra cùng một thao tác.
- Ít nhất 30 cảnh SVG thực sự khác nhau; không tính việc chỉ đổi một con số trên cùng một hình là một cảnh mới.
- Tối thiểu 140 `variantFamilyId` khác nhau trên 200 câu.
- Một họ câu có tối đa ba câu trong toàn catalog của một hình và tối đa hai câu ở cùng một mức độ khó.

## 4. Nội dung bắt buộc theo từng hình

### 4.1 Hình lập phương - Khối 7

- Nhận diện vật thể và phản ví dụ.
- Mặt, cạnh, đỉnh; mặt đối diện; cạnh song song, vuông góc và bằng nhau.
- Đọc ký hiệu trên mô hình `ABCD.A'B'C'D'`.
- Hình khai triển đúng, sai và vị trí các mặt sau khi gấp.
- Diện tích một mặt, diện tích xung quanh, diện tích toàn phần và thể tích.
- Tìm ngược cạnh từ diện tích hoặc thể tích.
- Bài mở nắp, bọc vật liệu, xếp khối, khay đá, hộp, bể và cắt bỏ một phần.
- So sánh khi cạnh thay đổi; phân biệt hệ số thay đổi độ dài, diện tích và thể tích.
- Đường chéo mặt và đường chéo khối chỉ dùng ở mức mở rộng phù hợp kiến thức Pythagore.

### 4.2 Hình hộp chữ nhật - Khối 7

- Mặt, cạnh, đỉnh; ba nhóm cạnh; mặt đối diện và quan hệ vuông góc.
- Đọc mô hình có dài, rộng, cao và ký hiệu đỉnh.
- Hình khai triển, ghép mặt, hộp kín, hộp không nắp.
- Diện tích xung quanh, toàn phần, thể tích và dung tích.
- Tìm ngược một kích thước; bài toán mực nước và sức chứa.
- Đổi `cm³`, `dm³`, `m³`, ml và lít.
- Bài xếp hộp, đóng gói, sơn tường, bể nước, thùng xe, hộp sữa và khay chứa.
- Hình ghép, phần bị khoét và so sánh hai hộp cùng thể tích.

### 4.3 Lăng trụ đứng tam giác - Khối 7

- Hai đáy tam giác bằng nhau, ba mặt bên, cạnh bên và chiều cao.
- Ký hiệu đỉnh, cạnh đáy, cạnh bên và các mặt.
- Hình khai triển gồm hai tam giác và ba hình chữ nhật.
- Diện tích đáy tam giác theo đáy - chiều cao hoặc tam giác vuông.
- Diện tích xung quanh, toàn phần và thể tích.
- Tìm ngược chiều cao lăng trụ hoặc đại lượng của tam giác đáy.
- Lều chữ A, lịch bàn, lăng kính, bánh ngọt, khối chèn bánh xe và mái che.
- Bài toán vật liệu, sức chứa, tỉ lệ và hình ghép.

### 4.4 Lăng trụ đứng tứ giác - Khối 7

- Quan hệ giữa hình hộp chữ nhật, hình lập phương và lăng trụ đứng tứ giác.
- Đáy là hình chữ nhật, hình vuông, hình bình hành hoặc hình thang phù hợp dữ kiện.
- Mặt, cạnh, đỉnh; cạnh bên; mặt cắt song song với đáy.
- Hình khai triển và nhận diện đúng loại lăng trụ.
- Tính diện tích đáy tứ giác trước khi tính diện tích hoặc thể tích khối.
- Tìm ngược chiều cao, diện tích đáy hoặc kích thước đáy.
- Mương, thùng máy nông nghiệp, khay linh kiện, hộp khẩu trang và khối chặn bánh xe.
- Hình ghép, phần bậc, chi phí vật liệu và tỉ lệ thể tích.

### 4.5 Hình chóp tam giác đều - Khối 8

- Đỉnh chóp, đáy tam giác đều, cạnh đáy, cạnh bên, mặt bên và đường cao.
- Chân đường cao, tâm đáy và trung đoạn; phân biệt trung đoạn với đường cao khối.
- Các mặt bên là tam giác cân bằng nhau; không mặc định mọi mặt đều là tam giác đều.
- Hình khai triển đúng, sai và quan hệ khi gấp.
- Diện tích xung quanh theo nửa chu vi đáy và trung đoạn; thể tích theo diện tích đáy và chiều cao.
- Tìm ngược chiều cao, diện tích đáy, trung đoạn hoặc cạnh đáy.
- Quan hệ Pythagore ở tam giác thích hợp, không suy diễn sai vị trí vuông góc.
- Mái che, chậu treo, mô hình nam châm, cột mốc và vật thể trang trí.
- So sánh với lăng trụ cùng đáy và chiều cao; bài vật liệu và tỉ lệ.

### 4.6 Hình chóp tứ giác đều - Khối 8

- Đáy hình vuông, đỉnh chóp, đường cao, tâm đáy, cạnh bên và trung đoạn.
- Phân biệt chiều cao, trung đoạn và cạnh bên trên hình có ký hiệu.
- Hình khai triển gồm một hình vuông và bốn tam giác cân.
- Diện tích xung quanh, toàn phần và thể tích.
- Quan hệ Pythagore giữa chiều cao, trung đoạn, nửa cạnh đáy và nửa đường chéo đáy.
- Tìm ngược cạnh đáy, chiều cao, trung đoạn hoặc diện tích đáy.
- Kim tự tháp, lều, mái nhà, hộp quà, mô hình trưng bày và công trình kiến trúc.
- Bài toán vật liệu, thể tích không gian, tỉ lệ và so sánh hai khối.

### 4.7 Hình trụ - Khối 9

- Hai đáy tròn, trục, bán kính, đường kính, đường sinh và chiều cao.
- Hình trụ tạo bởi phép quay hình chữ nhật; mặt cắt qua trục và mặt cắt song song đáy.
- Hình khai triển gồm một hình chữ nhật và hai hình tròn.
- Chu vi đáy, diện tích đáy, diện tích xung quanh, diện tích toàn phần và thể tích.
- Hộp hở một đáy, ống rỗng và phần vật liệu cần dùng.
- Tìm ngược bán kính, đường kính hoặc chiều cao.
- Đổi thể tích sang dung tích; bài dâng nước và phần chứa thực tế.
- Lon, thùng rác, bồn, ống, trống, đèn trời và bao bì.
- Hình ghép trụ - nón, trụ - nửa cầu và so sánh khi bán kính thay đổi.

### 4.8 Hình nón - Khối 9

- Đỉnh, đáy tròn, bán kính, đường kính, chiều cao và đường sinh.
- Phép quay tam giác vuông; mặt cắt qua trục.
- Hình khai triển gồm hình quạt tròn và hình tròn đáy; quan hệ cung quạt với chu vi đáy.
- Quan hệ Pythagore giữa bán kính, chiều cao và đường sinh.
- Diện tích xung quanh, toàn phần và thể tích.
- Tìm ngược bán kính, chiều cao hoặc đường sinh.
- Đống vật liệu, mũ, mái, phễu, kem ốc quế, cốc giấy và công trình.
- Hình ghép trụ - nón, phần vành khăn, bài vật liệu và tỉ lệ.

### 4.9 Hình cầu - Khối 9

- Tâm, bán kính, đường kính, mặt cầu và hình cầu.
- Hình cầu tạo bởi phép quay nửa hình tròn.
- Mặt cắt bởi mặt phẳng, đường tròn lớn và quan hệ bán kính mặt cắt.
- Diện tích mặt cầu và thể tích hình cầu.
- Tìm ngược bán kính hoặc đường kính từ diện tích, thể tích hoặc chu vi đường tròn lớn.
- Bán cầu, một phần hình cầu và hình ghép với hình trụ.
- Quả bóng, địa cầu, bể cá, khinh khí cầu, bồn chứa và vật thể thiên nhiên.
- Đổi đơn vị, làm tròn, phần thể tích, so sánh và hệ số thay đổi theo bán kính.
- Không tạo câu hình khai triển của hình cầu vì hình cầu không có hình khai triển phẳng chính xác.

## 5. Chuẩn thiết kế câu hỏi

### 5.1 Câu `choice`

- Có đúng bốn lựa chọn A/B/C/D.
- Chỉ có một lựa chọn đúng rõ ràng.
- Các phương án nhiễu phải xuất phát từ lỗi sai có thật, không dùng số ngẫu nhiên vô nghĩa.
- Hạn chế câu phủ định; nếu bắt buộc dùng “sai” hoặc “không đúng”, từ phủ định phải được nhấn rõ.
- Không dùng “tất cả đáp án trên”, “cả A và B” hoặc lựa chọn phụ thuộc vị trí.

### 5.2 Câu `choice_blank`

- Vẫn có bốn lựa chọn A/B/C/D.
- Chỉ có đúng một `[[blank]]` trong prompt.
- Khoảng trống nằm đúng vị trí đại lượng, công thức hoặc kết luận cần chọn.
- Không viết câu theo kiểu “Chọn kết quả thích hợp” rồi thêm ô trống không có vai trò ngữ pháp.

### 5.3 Độ khó

| Mức | Chuẩn nhận diện |
|---|---|
| Dễ | Một kiến thức chính, tối đa một phép tính trực tiếp, dữ kiện quen thuộc, không có bước đổi đơn vị ẩn |
| Trung bình | Hai bước hoặc phải đọc hình, chọn công thức, tính ngược đơn giản, đổi đơn vị hay làm tròn |
| Khó | Từ ba bước suy luận, hình ghép, đại lượng ẩn, so sánh tỉ lệ, phát hiện sai hoặc lựa chọn chiến lược giải |

Câu khó không được tạo ra chỉ bằng cách dùng số lớn, số thập phân xấu hoặc phép tính dài. Ít nhất 75% câu khó của mỗi hình phải khó vì cấu trúc suy luận.

### 5.4 Đáp án, lời giải và chẩn đoán lỗi

Mỗi câu phải có:

- Đáp án đúng.
- Lời giải ngắn theo từng bước, có đơn vị.
- Kết luận bằng ngôn ngữ phù hợp học sinh Khối 7-9.
- Mã kiến thức đang kiểm tra.
- Với từng phương án sai: mã lỗi sai và một câu giải thích riêng.

Ví dụ mã lỗi:

- `radius_diameter_confusion`: nhầm bán kính và đường kính.
- `lateral_total_confusion`: nhầm diện tích xung quanh và toàn phần.
- `missing_base_face`: quên một hoặc hai mặt đáy.
- `missing_one_third`: quên hệ số một phần ba của hình chóp hoặc hình nón.
- `area_volume_unit`: dùng đơn vị diện tích cho thể tích hoặc ngược lại.
- `linear_scale_for_area`: dùng hệ số độ dài cho diện tích.
- `linear_scale_for_volume`: dùng hệ số độ dài cho thể tích.
- `wrong_height`: nhầm đường cao, cạnh bên hoặc trung đoạn.

Kết quả làm bài lưu mã lỗi theo lựa chọn thực tế của học sinh. Nhờ vậy hệ thống có thể nói “Em đang hay nhầm bán kính với đường kính” thay vì chỉ nói chung “Em yếu công thức”.

### 5.5 Nguồn nội dung và nhãn AI

Mọi câu trong 9 PDF phải xuất hiện trong sổ đối soát nguồn với một trong bốn kết quả: giữ nguyên ý tưởng, sửa và xuất bản, gộp vì trùng, hoặc loại có lý do. Không được bỏ qua câu nguồn mà không ghi nhận.

- Câu lấy từ tài liệu cô Mai và chỉ được sửa lỗi kỹ thuật vẫn mang nguồn `teacher_source`, không gắn nhãn AI.
- Câu mới do hệ thống sáng tạo, kể cả câu mở rộng từ một bối cảnh nguồn, mang nguồn `ai_authored` và có nhãn AI.
- Việc dùng ImageGen để tái tạo ảnh không tự biến câu nguồn thành câu AI. Nguồn nội dung câu hỏi và nguồn hình ảnh là hai trường độc lập.
- Câu nguồn giữ file, trang, số câu và ghi chú nội dung đã sửa để có thể đối chiếu về sau.

### 5.6 Số, đơn vị và ký hiệu

- Mỗi câu xác định rõ dùng kết quả chính xác theo `π` hay dùng `π = 3,14`.
- Dùng dấu phẩy thập phân trong văn bản tiếng Việt, nhưng dữ liệu tính toán lưu dạng số chuẩn.
- Không trộn `cm`, `cm²`, `cm³`, lít và ml nếu không chủ ý kiểm tra đổi đơn vị.
- Kết quả làm tròn phải ghi rõ chữ số hoặc hàng cần làm tròn.
- Ký hiệu đỉnh, cạnh và mặt phải đồng nhất giữa prompt, hình và lời giải.

## 6. Chuẩn hình ảnh

### 6.1 SVG hình học

SVG được tạo từ dữ liệu hình học có cấu trúc, không vẽ thủ công tùy ý cho từng câu. Mỗi hình lưu các ràng buộc cần kiểm tra như:

- Điểm, đoạn, mặt, bán kính, chiều cao và đường sinh.
- Quan hệ song song, vuông góc, bằng nhau và cạnh khuất.
- Giá trị số đo và đơn vị.
- Vị trí nhãn và đường dóng.

Quy tắc hiển thị:

- Cạnh khuất dùng nét đứt; cạnh thấy dùng nét liền.
- Không dùng phối cảnh làm sai quan hệ hình học.
- Không để nhãn che cạnh, giao nhau hoặc chạm mép ảnh.
- Ký hiệu không nhỏ hơn mức đọc được trên màn hình rộng 360 px.
- Hình có nút phóng to trên mobile và tablet.
- Không dùng màu là tín hiệu duy nhất; phải có nét, nhãn hoặc hoa văn hỗ trợ.

### 6.2 Vật thể thực bằng ImageGen

ImageGen chỉ tạo vật thể và bối cảnh, không được tự vẽ số đo, công thức, chữ hoặc ký hiệu hình học. Các mũi tên và số đo chính xác được chồng bằng lớp SVG do hệ thống sinh.

Mỗi ảnh phải:

- Cho thấy rõ đặc trưng hình học cần nhận diện.
- Không có thương hiệu, chữ rác hoặc vật thể thừa gây hiểu nhầm.
- Có tỷ lệ và phối cảnh tự nhiên.
- Dùng nền đơn giản, tương phản tốt với vật thể.
- Có phiên bản WebP tối ưu, đường dẫn ổn định và prompt tái tạo được lưu trong manifest.
- Có mô tả `alt` không tiết lộ đáp án.

Với vật thể chỉ gần giống khối hình, câu hỏi phải dùng cách nói “có dạng gần với” hoặc nêu rõ phần nào của vật thể được mô hình hóa.

### 6.3 Hình nhiều lựa chọn

Hệ thống cần hỗ trợ:

- Một hình ở prompt.
- Bốn hình tương ứng A/B/C/D.
- Một ảnh thực kết hợp sơ đồ kích thước.
- Hai hình đặt cạnh nhau để so sánh.

Không ghép bốn ảnh thành một bitmap có chữ A/B/C/D cố định. UI tự dựng lưới lựa chọn để có thể đảo đáp án, phóng to ảnh và dùng tốt trên mobile.

## 7. Taxonomy phục vụ luyện tập cá nhân hóa

`topic` hiện tại vẫn được giữ để tương thích, nhưng cần thêm tầng lọc dành cho học sinh:

| `practiceTopicCode` | Nhãn hiển thị |
|---|---|
| `fundamentals` | Kiến thức cơ bản |
| `structure` | Cấu tạo và đọc hình |
| `spatial` | Khai triển và biểu diễn không gian |
| `formula` | Ôn công thức |
| `direct_calculation` | Tính toán cơ bản |
| `inverse_calculation` | Tìm đại lượng chưa biết |
| `units_estimation` | Đổi đơn vị và ước lượng |
| `real_world` | Bài toán thực tế |
| `reasoning` | Suy luận và sửa sai |

Mỗi câu cần thêm hoặc chuẩn hóa các trường:

- `learningObjectiveCode`: mục tiêu học cụ thể.
- `practiceTopicCode`: nhóm học sinh có thể chọn trong menu Luyện tập.
- `subtopicCode`: phần kiến thức chi tiết.
- `cognitiveLevel`: nhớ, hiểu, vận dụng hoặc phân tích.
- `visualType`: không hình, SVG, ảnh thực, ảnh kết hợp hoặc lưới lựa chọn.
- `contextType`: trừu tượng, học đường, gia đình, thể thao, kiến trúc, kỹ thuật hoặc thiên nhiên.
- `optionDiagnostics`: mã lỗi và phản hồi của từng phương án.
- `verificationSpec`: dữ liệu để máy kiểm lại đáp án, đơn vị và ràng buộc hình.
- `revision` và `contentHash`: quản lý phiên bản, tránh sửa âm thầm.

## 8. Quy tắc chống trùng và chống “đổi số”

Một câu không được coi là mới nếu chỉ thay số nhưng vẫn giữ nguyên:

- Đại lượng cần tìm.
- Chuỗi phép toán.
- Hình hoặc bối cảnh.
- Cấu trúc các phương án nhiễu.

Cổng kiểm tra gồm:

1. Chuẩn hóa văn bản để bắt trùng chính xác.
2. So khớp `variantFamilyId` và đồ thị phép toán.
3. So tương đồng ngữ nghĩa giữa prompt, lời giải và bối cảnh.
4. So fingerprint hình ảnh và template SVG.
5. Giới hạn tối đa ba câu trong một họ.

Một lượt 10 câu không có hai câu cùng họ, không có hai câu cùng một vật thể thực và ưu tiên không lặp câu học sinh đã gặp trong 30 câu gần nhất.

## 9. Cổng kiểm định trước khi xuất bản

### 9.1 Kiểm định dữ liệu

- Đúng 200 câu mỗi hình, 1.800 câu toàn hệ thống.
- Đúng ma trận 80 dễ - 80 trung bình - 40 khó.
- Đúng 150 `choice` - 50 `choice_blank`.
- Đúng quota loại hình ảnh.
- Bốn phương án khác nhau và có đúng một đáp án đúng.
- Vị trí đáp án A/B/C/D cân bằng, mỗi vị trí mục tiêu 25% với sai số tối đa 5%.
- Không có ký tự điều khiển, công thức hỏng hoặc đơn vị không hợp lệ.
- Mọi câu có lời giải, hint, taxonomy, nguồn và revision.

### 9.2 Kiểm định toán học

- Tính lại đáp án bằng hàm kiểm chứng độc lập với hàm sinh câu.
- Kiểm tra phương án nhiễu không vô tình trùng đáp án sau làm tròn.
- Kiểm tra điều kiện tồn tại của hình, ví dụ đường sinh nón phải lớn hơn bán kính.
- Kiểm tra hình ghép không chồng thể tích hoặc cộng thừa mặt tiếp xúc.
- Kiểm tra câu tìm ngược không có nhiều nghiệm hợp lệ trong phạm vi đề bài.

### 9.3 Kiểm định sư phạm và ngôn ngữ

- Câu đúng phạm vi chương trình của khối tương ứng.
- Câu dễ, trung bình, khó đạt chuẩn nhận thức đã định nghĩa.
- Không dùng câu mẹo, văn phong gây áp lực hoặc bối cảnh xa lạ không cần thiết.
- Không dùng dữ kiện thừa nếu dữ kiện đó không chủ ý kiểm tra khả năng chọn lọc thông tin.
- Lời giải đủ để học sinh tự sửa sai nhưng không dài như một bài giảng mới.

### 9.4 Kiểm định hình ảnh và giao diện

- Render mọi SVG ở desktop, tablet và mobile.
- Phát hiện nhãn chồng, chữ quá nhỏ, cạnh khuất sai hoặc số đo không khớp prompt.
- Kiểm tra ảnh thực đúng vật thể, không có chữ rác và không tạo hiểu nhầm hình học.
- Kiểm tra lưới bốn hình vẫn rõ khi đảo vị trí đáp án.
- Kiểm tra ảnh tải chậm không làm nhảy bố cục câu hỏi.

Chỉ khi toàn bộ cổng kiểm định đều đạt thì batch câu hỏi AI mới được chuyển sang `published`. Không yêu cầu anh hoặc cô Mai duyệt tay từng câu.

## 10. Luật chọn câu cho học sinh và bài kiểm tra

### 10.1 Luyện tập 10 câu

Mặc định:

- 4 dễ, 4 trung bình, 2 khó.
- 3-4 câu có hình, trong đó ưu tiên ít nhất một SVG và một vật thể thực.
- Không lặp họ câu, vật thể hoặc cùng một lỗi sai mục tiêu quá dày.
- Nếu học sinh chọn một `practiceTopicCode`, ít nhất 7/10 câu thuộc nhóm đó; 3 câu còn lại dùng để ôn nền tảng và kiểm tra khả năng chuyển giao.

### 10.2 Luyện phần còn yếu

Đề gợi ý tiếp theo dùng tỷ lệ:

- 60% câu tập trung đúng lỗi hoặc subtopic còn yếu.
- 30% câu ôn kiến thức nền liên quan.
- 10% câu tổng hợp để tránh học thuộc mẫu.

### 10.3 Bài kiểm tra của giáo viên

- Tiếp tục dùng ma trận mức đề dễ, trung bình, khó hiện tại.
- Giáo viên có thể lọc thêm nhóm kiến thức nếu muốn.
- `same_set` vẫn là mặc định để đảm bảo công bằng.
- `equivalent_random` chỉ bật sau khi các câu có dữ liệu thực tế đủ để hiệu chỉnh độ khó tương đương.

## 11. Kho đề của quản trị viên và giáo viên

Menu Kho đề cần có:

- Thống kê tổng số câu và tiến độ 200/200 cho từng hình.
- Bộ lọc hình khối, khối lớp, độ khó, dạng câu, nhóm kiến thức, loại hình, nguồn và trạng thái.
- Tìm kiếm theo nội dung, mã câu hoặc nguồn tài liệu.
- Xem trước đúng giao diện học sinh, gồm cả phóng to hình.
- Nhãn `AI` nhẹ cho câu AI; câu nguồn hiển thị file và trang tham chiếu.
- Cảnh báo nếu câu cùng họ hoặc có mức tương đồng cao.
- Giáo viên chỉ xem và sử dụng câu trong đề.
- Quản trị viên có nút `Xóa`; về kỹ thuật thao tác này chuyển câu sang `archived`, không xóa snapshot của các lượt làm cũ.

## 12. Kiến trúc lưu trữ và phát hành

### 12.1 Dữ liệu câu hỏi

Bảng `exercise_bank` có thể chứa 1.800 câu mà không tạo áp lực đáng kể cho Turso. Tuy nhiên cần thay đổi quy trình phát hành:

- Không xóa toàn bộ bảng trước mỗi lần seed.
- Upsert theo `canonicalKey` và `revision`.
- Câu không còn dùng được chuyển sang `archived`.
- Giữ stable ID để lịch sử, thống kê và cache không bị đứt.
- Batch publish có manifest, checksum và báo cáo số lượng theo ma trận.

### 12.2 Tài sản hình ảnh

- SVG tham số hóa và renderer hình học nằm trong source code.
- Ảnh thực phiên bản WebP được đóng gói trong `public/question-bank/real-objects` để cùng phiên bản với source code và phát hành qua Cloudflare.
- Metadata ảnh, kích thước, alt, prompt tái tạo và nguồn được lưu trong asset manifest.
- Lớp số đo SVG tách khỏi ảnh ImageGen để có thể sửa toán học mà không sinh lại ảnh.

## 13. Kế hoạch triển khai sau khi tài liệu được duyệt

### Giai đoạn 1 - Chuẩn hóa nền tảng

- Mở rộng taxonomy, option diagnostics, asset spec và revision.
- Tách catalog khỏi file sinh câu đơn khối hiện tại.
- Đổi seed từ delete-all sang upsert/archiving.
- Nâng test readiness từ 50 lên 200 câu mỗi hình.

### Giai đoạn 2 - Kiểm định lại 450 câu hiện có

- Giữ câu tốt.
- Sửa câu nguồn sai hoặc chưa rõ.
- Gom, thay hoặc loại các biến thể chỉ đổi số.
- Gắn taxonomy và lỗi sai cho từng phương án.
- Đưa hình tổng quát về đúng dữ kiện riêng của câu.

### Giai đoạn 3 - Biên soạn đủ 1.800 câu

- Sinh theo từng ô của ma trận, không sinh tự do theo số lượng.
- Mỗi batch khóa trước hình, năng lực, độ khó, loại câu, visual type và bối cảnh.
- Chạy kiểm định toán học, ngôn ngữ, trùng lặp và phân bố đáp án sau mỗi batch.

### Giai đoạn 4 - Hoàn thiện tài sản hình

- Vẽ SVG tham số hóa và các hình đặc thù.
- Tạo vật thể thực bằng ImageGen.
- Tạo lớp đo kích thước và lưới lựa chọn.
- Render QA trên desktop, tablet và mobile.

### Giai đoạn 5 - Nâng Kho đề và bộ chọn câu

- Thêm bộ lọc và preview cho admin/teacher.
- Thêm chọn nhóm kiến thức trong menu Luyện tập.
- Nâng selector để cân bằng hình, họ câu, lịch sử đã gặp và điểm yếu.

### Giai đoạn 6 - Kiểm thử và phát hành

- Chạy toàn bộ test catalog, chấm điểm, luyện tập, bài thi và snapshot.
- Kiểm tra hiệu năng truy vấn 1.800 câu và cache ảnh.
- Chạy thử đề mẫu cho đủ 9 hình và mọi bộ lọc.
- Commit, push, seed production và phát hành Cloudflare sau khi mọi cổng đạt.

Khi học sinh chọn đồng thời một nhóm kiến thức và một mức độ, nhóm kiến thức
được giữ tuyệt đối. Mức độ là ưu tiên: nếu lát cắt chính xác chưa đủ 10 câu,
hệ thống bổ sung mức gần nhất trong cùng nhóm. Câu của ba lượt gần đây được
tránh theo nguyên tắc tốt nhất có thể; chỉ tái sử dụng khi kho hẹp đã hết câu
chưa gặp, thay vì âm thầm chuyển sang nhóm kiến thức khác.

## 14. Tiêu chí hoàn thành cuối cùng

Hạng mục chỉ được coi là hoàn thành khi:

- Mỗi hình có đúng 200 câu và đạt toàn bộ ma trận.
- Mỗi câu có đáp án, lời giải, taxonomy, diagnostics và nguồn rõ ràng.
- Không còn họ câu chiếm tỷ trọng lớn chỉ vì đổi số.
- Hình SVG đúng toán học; ảnh thực rõ và không chứa số đo do AI tự vẽ.
- Học sinh có thể luyện theo hình, kiến thức, mức độ hoặc phần còn yếu.
- Giáo viên có thể tạo đề và xem trước kho một cách rõ ràng.
- Admin biết câu nào do AI tạo và có thể loại câu khỏi catalog.
- Tất cả luồng chạy tốt trên desktop, tablet và mobile trước khi phát hành.

# Kiểm tra kho bài tập hình khối (30/09/2026)

## Phạm vi và kết luận

Đối chiếu phần trắc nghiệm và vận dụng của 9 PDF trong `Kho đề` với các câu nguồn PDF đang xuất bản trong `sourceVisualQuestionBank.ts`. Bỏ qua phần ví dụ mở đầu mỗi file theo yêu cầu. Kiểm tra phép tính, đơn vị, tính duy nhất của đáp án, hình minh họa và các ảnh đang dùng trên website. Các PDF gốc được giữ nguyên để giáo viên có thể đối chiếu.

**Chưa nên nhập nguyên xi toàn bộ bài tập từ PDF vào kho xuất bản.** Các lỗi dưới đây đã được xác nhận bằng bản PDF render; nhiều câu có đáp án tô đỏ sai, không có lựa chọn đúng hoặc có hơn một lựa chọn đúng. Các câu nguồn PDF đã có trên website nhìn chung đã sửa các phép tính và đơn vị tương ứng; riêng câu đèn trời được làm rõ trong mã ở đợt kiểm tra này.

## Trạng thái hiệu đính

- Đã xuất **9 PDF hiệu đính** tại `../Kho đề/Bản hiệu đính 2026-09-30/`. Mỗi tập đặt câu hỏi, đáp án và giải thích đã sửa ở đầu; vùng câu và lời giải sai trên trang gốc được che và ghi chỉ dẫn tới phần đầu. PDF gốc được giữ để đối chiếu.
- Có 27 mục lỗi/thiếu số được thay thế. Tập chóp tứ giác còn nhận thêm 1 bài chuyển từ tập chóp tam giác đều. Đã sửa nhan đề tập hình trụ và cách ghi hàng phần mười trong tập hình nón.
- Bốn hình mờ đã được vẽ lại bằng ImageGen thông qua model `cx/gpt-5.5-image`; số đo/chữ được đặt bằng mã để giữ chính xác. Bản mới được dùng trên website, và các tập PDF liên quan có trang hình rõ hơn ở đầu tập.
- Đã chạy `pnpm db:seed-question-bank` trên cơ sở dữ liệu cục bộ: 169 câu không do AI tạo đang xuất bản, 1 631 câu AI được lưu trạng thái lưu trữ. Bốn câu tương ứng trỏ tới ảnh mới.

## Những câu cần sửa trong PDF nguồn

| File, trang | Câu | Vấn đề và cách sửa |
| --- | --- | --- |
| `BAI TAP HH CHU NHAT.pdf`, 4 | 13 | Kết quả chiều cao là **1,5 m**, nhưng cả bốn lựa chọn đều ghi cm; đổi đơn vị của lựa chọn đúng thành m. |
| `BAI TAP HH CHU NHAT.pdf`, 4 | 17 | A, B và C đều là các cặp cạnh bằng nhau; PDF tô đỏ D (sai). Viết lại thành câu chọn *cặp không bằng nhau* hoặc đổi ba phương án nhiễu. |
| `BAI TAP HH CHU NHAT.pdf`, 5 | 20 | A sai vì `AD = 3 cm`, B sai vì `D'C' = 6 cm`; câu chọn một kết luận không đúng có **hai đáp án**. |
| `BAI TAP HH CHU NHAT.pdf`, 6 | Bài 5 | `12,5 × 10,5 × 22,5 × 80% = 2 362,5 cm³ = 2,3625 lít`, làm tròn đến lít là **2 lít**. Lời giải ghi `236,25` rồi kết luận `236 lít`; không lựa chọn nào đúng. |
| `BAI TAP HINH LAP PHUONG.pdf`, 2 | 8 | Diện tích hộp không nắp là `5 × 23² = 2 645 cm² = 0,2645 m²`. Đáp án tô đỏ C ghi `m³`; D `0,26 m²` chỉ là gần đúng, nhưng đề không yêu cầu làm tròn. |
| `BAI TAP HINH LAP PHUONG.pdf`, 3-4 | 17-18 | Hai câu trùng nguyên văn và trùng lựa chọn; chỉ giữ một câu. |
| `BAI TAP HINH LAP PHUONG.pdf`, 4 | 19 | Đáp án tô đỏ A (`a³`) là công thức thể tích. Diện tích xung quanh đúng là **D: `4a²`**. |
| `BAI TAP HINH LAP PHUONG.pdf`, 4-5 | Bài 3 | Câu hỏi đòi *thể tích và diện tích bìa* nhưng chỉ có một ô đáp án ghi `cm³`, đáp án tô đỏ `54`. Tách thành hai ý: **27 cm³** và **54 cm²**. |
| `BAI TAP LANG TRU DUNG TAM GIAC.pdf`, 3 | 10 | Hình dùng kích thước mét; kết quả là **9,6 m³**, nhưng mọi lựa chọn ghi `cm³` hoặc `cm²`. |
| `BAI TAP LANG TRU DUNG TAM GIAC.pdf`, 7-8 | Bài 5b | Lời giải tính đúng `3 × 3 × 10 = 90 cm²`; các lựa chọn `3,9 / 39 / 390 / 3900` không chứa 90, và PDF tô đỏ 39. |
| `BAI TAP LANG TRU DUNG TU GIAC.pdf`, 1 | 1 | B (`hình chữ nhật`) và D (`hình tam giác`) đều là hình phẳng, không phải lăng trụ; câu chọn một phương án sai có **hai đáp án**. |
| `BAI TAP LANG TRU DUNG TU GIAC.pdf`, 3 | 16 | A/C đều `V = Sh`, B/D đều `V = 2Sh`; lặp đáp án, có hai lựa chọn đúng. |
| `BAI TAP LANG TRU DUNG TU GIAC.pdf`, 4-5 | Bài 1 | Thể tích đất là **45 m³** như lời giải, nhưng ô hỏi ghi `cm³`; đổi đơn vị hỏi thành m³. |
| `BAI TAP HINH CHOP TAM GIAC DEU.pdf`, 4 | 16 | B (`đôi một bằng nhau`) và C (`bằng nhau`) cùng đúng; chỉ giữ một cách diễn đạt. |
| `BAI TAP HINH CHOP TAM GIAC DEU.pdf`, 4 | 17 | Đáp án tô đỏ C mô tả hình chóp đều nói chung, không riêng chóp tam giác; D cũng rộng như vậy. B mới nêu riêng đáy tam giác đều và mặt bên tam giác cân. Viết lại phương án để chỉ có một định nghĩa đủ và đúng. |
| `BAI TAP HINH CHOP TAM GIAC DEU.pdf`, 5 | Bài 1 | Đây là bài **chóp tứ giác đều** (mái che bốn mặt), đang nằm trong file chóp tam giác đều; chuyển sang đúng chủ đề. Kết quả `6,92 m²` là đúng với `√3 ≈ 1,73`. |
| `BAI TAP HINH CHOP TU GIAC DEU.pdf`, 2 | 5 | Chỉ tăng *cạnh bên* hai lần không buộc chu vi đáy thay đổi. Không lựa chọn nào diễn đạt `không đổi`/`không xác định`; cần sửa giả thiết nếu muốn hỏi phép phóng to toàn khối. |
| `BAI TAP HINH CHOP TU GIAC DEU.pdf`, 4 | 15 | Chiều cao khối `6 cm` không thể lớn hơn trung đoạn mặt bên `4 cm`. Phép tính `162 cm³` từ diện tích xung quanh bỏ qua dữ kiện hình học bất khả thi; thay bộ số liệu trước khi dùng. |
| `BT HINH TRU.pdf`, 3 | 13 | Câu này hỏi **hình nón**, nằm lẫn trong file hình trụ; chuyển sang chủ đề nón hoặc thay câu. |
| `BT HINH TRU.pdf`, 5 | Bài 3 | Ô hỏi ghi `cm²` nhưng lời giải ra `0,8π m²`. Ngoài ra, `không có một đáy` vẫn còn một đáy: nếu dán cả đáy còn lại thì diện tích là `0,96π m²`. Nêu rõ *chỉ tính mặt xung quanh* nếu muốn giữ đáp án `0,8π m²`. |
| `BT HINH TRU.pdf`, 6 | Bài 5 | Ô hỏi ghi `cm³` nhưng đáp án `0,1005` là **m³**. Tương đương **100 480 cm³** khi lấy `π ≈ 3,14`. |
| `BT HINH NON.pdf`, 3 | 14 | Câu chữ ghi tam giác `AOC` vuông tại C rồi lại nói quay tam giác `ABC` quanh AO; hình vẽ có góc vuông tại **O**. Sửa thành AOC vuông tại O. `AC = √74 ≈ 8,60 cm`; câu yêu cầu hai chữ số thập phân nhưng lựa chọn tô đỏ viết `8,6`. |
| `BT HINH NON.pdf`, 4 | Bài 1 | Các lựa chọn `603,19`, `603,2` và `603` đều là xấp xỉ của `192π dm³` ở các độ chính xác khác nhau. Nêu rõ làm tròn đến hàng đơn vị nếu muốn chọn `603 dm³`. |
| `BT HINH NON.pdf`, 6-7 | Bài 5 | `√(18² + 11²) = √445 ≈ 21,095`, không bằng 21. Với `π ≈ 3,14`, diện tích là `≈ 728,62 cm²`, làm tròn **729 cm²**; PDF tô đỏ 726 và không có lựa chọn 729. |
| `BT HINH CAU.pdf`, 2 | 3 | Với mặt phẳng *bất kỳ*, mặt phẳng tiếp xúc chỉ cho một điểm, mặt phẳng ở ngoài không có mặt cắt. Giới hạn thành mặt phẳng cắt **qua phần trong** của hình cầu để đáp án `hình tròn` luôn đúng. |
| `BT HINH CAU.pdf`, 3-4 | Sau câu 17 | Thiếu số thứ tự **Câu 18**; kiểm tra xem bị mất bài hay chỉ nhảy số. |
| `BT HINH CAU.pdf`, 6 | Bài 4 | Hỏi thể tích nhưng ô đơn vị ghi `cm²`; phải là **cm³**. `V = 2304π ≈ 7 238 cm³` khi làm tròn đến đơn vị. |

Lỗi trình bày khác: đầu `BT HINH TRU.pdf` ghi nhầm tiêu đề **HÌNH HỘP CHỮ NHẬT**; `BT HINH NON.pdf` Bài 3 nên đổi "hàng phần chục" thành "hàng phần mười".

## Trạng thái kho đang dùng trên website

- Các câu có `sourceItemNo` thuộc phần ví dụ không nằm trong phạm vi kiểm tra này.
- Có **34 câu gắn nguồn PDF ngoài phần ví dụ** đang xuất bản. Mỗi câu có đáp án xuất hiện đúng một lần trong các lựa chọn; ảnh tham chiếu đều tồn tại. Các phép tính nguồn đang dùng được đối chiếu với PDF và tính lại. Câu `BT HINH NON.pdf` Bài 5 trên website đã chọn **729 cm²** thay vì 726 của PDF.
- `BT HINH TRU.pdf` Bài 3 trên website đã được sửa câu hỏi thành **chỉ tính mặt xung quanh, không tính hai mặt đáy**, khớp với `0,8π m²`. Dòng giải thích của `BT HINH NON.pdf` Bài 5 đã được tính lại đến `728,62 cm²`. Hình khai triển lập phương được sửa nhãn nguồn từ Câu 12 thành **Câu 9**. Các câu lỗi khác trong bảng được sửa trong PDF hiệu đính; chưa nhập thêm chúng vào kho website.
- Đây là kiểm tra nội dung từ PDF và các câu nguồn PDF đã xuất bản. Các câu tự biên trong kho hiện hành được rà tự động về trùng lựa chọn, tính duy nhất của đáp án và đường dẫn ảnh; cần duyệt sư phạm riêng nếu dùng cho đề chính thức.

## Hình minh họa

Ảnh vật thể và sơ đồ SVG còn lại trong các câu đã xuất bản phù hợp câu hỏi, đủ rõ để giữ. Bốn ảnh cắt từ PDF dưới đây đã được thay bằng bản vẽ lại, có nhãn đo chính xác và được kiểm tra trực quan:

| Hình gốc đã thay | Câu | Dữ kiện đã giữ trong bản mới |
| --- | --- | --- |
| `triangular_prism/camp-tent-diagram.webp` | Lều trại, Bài 3 | Đáy tam giác 3,2 m, cao 1,2 m, chiều dài lăng trụ 5 m, hai mái 2 m. |
| `cylinder/painted-trash-bin.webp` | Thùng rác, Bài 1a | Bán kính 11 cm (từ tâm ra mép), chiều cao 30 cm, một nắp. |
| `sphere/earth-globe.webp` | Trái Đất, Bài 1 | Xích đạo là vòng tròn lớn đi qua giữa mặt cầu; cực Bắc ở trục. |
| `sphere/spherical-end-tank.webp` | Bồn xăng, Bài 5 | Phần trụ dài 3,6 m, hai đầu là hai nửa cầu, đường kính chung 1,8 m. |

Trong môi trường này, tên `gpt-image-2` không định tuyến tới provider đã cấu hình; `cx/gpt-5.5-image` hoạt động qua 9router. Bốn hình nền đã được tạo với tên model đúng; lớp nhãn số đo được thêm riêng bằng `scripts/annotate-question-bank-imagegen.py`. Ảnh cuối là `camp-tent-diagram-v2.webp`, `painted-trash-bin-v2.webp`, `earth-globe-v2.webp`, `spherical-end-tank-v2.webp` trong `public/question-bank/visual/`.

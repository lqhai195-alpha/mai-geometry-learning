# Bàn giao duyệt kho đề trên product

## Trạng thái trước khi cô Mai kiểm tra

- Kho product sau migration và seed ngày 01/10/2026: 169 câu không do AI tạo ở trạng thái `published`; 1.631 câu gắn cờ AI ở trạng thái `archived`.
- Chủ dự án đã duyệt đưa nội dung hiện tại lên product ngày 01/10/2026. Cô Mai sẽ kiểm tra và đề xuất cập nhật 169 câu ở đợt sau; không ghi nhận đây là kết quả duyệt sư phạm của cô Mai.
- 34 câu có nguồn PDF ngoài phần ví dụ mở đầu đã được đối chiếu trong [báo cáo kiểm tra](QUESTION_BANK_PDF_AUDIT_2026-09-30.md). Các câu tự biên còn lại cần cô Mai duyệt riêng.
- Đã xác nhận 24 migration và các số liệu trên trực tiếp ở database production. Bản Worker `0ca7728c-fd03-4fe5-913d-8b57e5ef1191` đang phục vụ product.

## Tài liệu đối chiếu

Chín PDF hiệu đính nằm tại `../Kho đề/Bản hiệu đính 2026-09-30/` tính từ gốc repo. PDF gốc nằm ở thư mục cha và được giữ nguyên. Mỗi bản hiệu đính đặt câu, đáp án và lời giải đã sửa ở đầu tập; vùng sai trong trang gốc có chỉ dẫn đối chiếu.

| Hình khối | PDF hiệu đính |
| --- | --- |
| Hình hộp chữ nhật | `BAI TAP HH CHU NHAT.pdf` |
| Hình lập phương | `BAI TAP HINH LAP PHUONG.pdf` |
| Lăng trụ đứng tam giác | `BAI TAP LANG TRU DUNG TAM GIAC.pdf` |
| Lăng trụ đứng tứ giác | `BAI TAP LANG TRU DUNG TU GIAC.pdf` |
| Chóp tam giác đều | `BAI TAP HINH CHOP TAM GIAC DEU.pdf` |
| Chóp tứ giác đều | `BAI TAP HINH CHOP TU GIAC DEU.pdf` |
| Hình trụ | `BT HINH TRU.pdf` |
| Hình nón | `BT HINH NON.pdf` |
| Hình cầu | `BT HINH CAU.pdf` |

## Cách cô Mai kiểm tra trên product

1. Mở phần Luyện tập của từng hình khối, làm thử các câu và xem đáp án, lời giải, đơn vị và hình minh họa.
2. Đối chiếu câu có nguồn PDF với bản hiệu đính, đặc biệt 27 mục sửa hoặc bổ sung trong báo cáo. Kiểm tra thêm 4 hình vẽ lại: lều, thùng rác, Xích đạo và bồn hai đầu nửa cầu.
3. Rà soát các câu tự biên về độ chính xác, cách diễn đạt, mức độ khó và đáp án nhiều lựa chọn. Ghi lại ID câu và nội dung cần sửa.
4. Xác nhận không có câu gắn cờ AI xuất hiện trong Luyện tập, Tự luyện, đề kiểm tra và bài luyện lại.
5. Chỉ ghi nhận đã duyệt khi có danh sách câu, phiên bản nội dung, người duyệt và ngày duyệt. Câu được sửa sau duyệt cần được duyệt lại.

Trạng thái bàn giao: **chủ dự án đã duyệt phát hành nội dung hiện tại; cô Mai kiểm tra trên product ở đợt sau**.

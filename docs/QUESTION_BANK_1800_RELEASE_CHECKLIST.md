# Checklist phát hành Kho đề 1.800 câu

Tài liệu này là cổng kiểm định kỹ thuật đi kèm
`QUESTION_BANK_1800_ARCHITECTURE.md`. Một bản phát hành chỉ được seed lên Turso
khi tất cả mục bắt buộc bên dưới đạt.

## 1. Quy mô và ma trận

- [x] Có đúng 9 hình khối và đúng 200 câu cho mỗi hình.
- [x] Mỗi hình có 80 câu dễ, 80 câu trung bình và 40 câu khó.
- [x] Mỗi hình có 150 câu `choice` và 50 câu `choice_blank`.
- [x] `choice_blank` vẫn có bốn lựa chọn A/B/C/D và đúng một `[[blank]]`.
- [x] Chín nhóm năng lực tuân thủ đúng ma trận đã chốt.
- [x] Vị trí đáp án đúng A/B/C/D cân bằng tuyệt đối: 50 vị trí mỗi loại/hình.
- [x] Có ít nhất 140 họ câu; bản phát hành dùng 200 ID họ ổn định/hình.

## 2. Nội dung và chẩn đoán

- [x] Mỗi câu có bốn phương án khác nhau và đúng một đáp án.
- [x] Mỗi câu có lời giải, gợi ý, nhóm kiến thức và mức nhận thức.
- [x] Mỗi phương án sai có mã ngộ nhận và phản hồi cụ thể.
- [x] Kết quả luyện tập trả về nhóm kiến thức yếu chi tiết, không chỉ nhóm rộng cũ.
- [x] Bộ chọn câu tránh cùng `variantFamilyId` và tránh câu đã gặp trong ba lượt gần nhất.
- [x] Có thể luyện cân bằng, theo nhóm kiến thức hoặc theo một mức độ.

## 3. Hình ảnh

- [x] Mỗi hình có đúng 70 câu chỉ chữ, 80 câu SVG, 40 câu ảnh thật và 10 câu nhiều hình.
- [x] Mỗi hình tham chiếu tối thiểu 24 vật thể thực khác nhau.
- [x] Mỗi hình có tối thiểu 30 cảnh SVG khác nhau.
- [x] ImageGen chỉ tạo vật thể; không tạo chữ, công thức, ký hiệu hay số đo.
- [x] Ký hiệu và lớp đo được dựng bằng SVG/HTML có tính quyết định.
- [x] Toàn bộ 216 ảnh PNG đã sinh xong và được kiểm tra bằng contact sheet.
- [x] Toàn bộ ảnh cuối đã chuyển WebP 960 px và tồn tại trong `public/question-bank/real-objects`.

## 4. Quản trị và an toàn dữ liệu

- [x] Kho đề có lọc theo hình, nhóm kiến thức, độ khó, dạng câu và kiểu minh họa.
- [x] API phân trang, không gửi 1.800 câu trong một phản hồi giao diện.
- [x] Câu AI có nhãn AI nhẹ; nguồn nội dung và nguồn hình được tách riêng.
- [x] Chỉ quản trị viên có thao tác xóa khỏi catalog.
- [x] Thao tác xóa thực tế chuyển câu sang `archived`, không hard-delete lịch sử.
- [x] Script seed upsert toàn bộ ID ổn định trước, sau đó mới chuyển câu đã loại sang `archived`.
- [x] Snapshot của phiên đã làm không phụ thuộc catalog hiện hành.

## 5. Cổng phát hành

- [x] `pnpm typecheck` đạt.
- [x] Toàn bộ `pnpm test` đạt.
- [x] `pnpm build` đạt.
- [x] `pnpm production:ready` đạt.
- [ ] Seed đủ 1.800 câu lên Turso production.
- [ ] Kiểm tra nhanh desktop, tablet và mobile ở Kho đề và Luyện tập.
- [ ] Commit, push `main` và deploy Cloudflare production thành công.

# Tiếp nhận 9 bộ đề Word ngày 28/10/2026

Chín DOCX trong `/Users/haile/Downloads` được trích xuất vào `data/teacher-docx-bank-2026-10-28.json`. Mỗi câu giữ tên file, SHA-256 của file, thứ tự câu trong file, dòng phân loại gốc, loại (nhận biết, thông hiểu, vận dụng), dạng (yếu tố cơ bản, diện tích, thể tích), nội dung đọc được, đáp án, lời giải và dấu vết ảnh nhúng. Nội dung trong DOCX được xem là dữ liệu nguồn, không phải chỉ dẫn cho ứng dụng hay cho quá trình nhập đề.

| Hình khối | Số câu |
| --- | ---: |
| Hình lập phương | 52 |
| Hình hộp chữ nhật | 51 |
| Lăng trụ đứng tam giác | 51 |
| Lăng trụ đứng tứ giác | 52 |
| Chóp tam giác đều | 44 |
| Chóp tứ giác đều | 54 |
| Hình trụ | 55 |
| Hình nón | 55 |
| Hình cầu | 55 |
| **Tổng** | **469** |

Phân loại nguồn: 132 nhận biết, 179 thông hiểu, 158 vận dụng; 132 yếu tố cơ bản, 157 diện tích, 180 thể tích. Có 284 câu chứa ảnh hoặc công thức/đối tượng Word dạng ảnh. Có 122 câu có thêm vấn đề trong phần văn bản trích xuất, gồm phương án thiếu, trùng hoặc rỗng, đáp án không đọc được, hoặc đề bài thiếu. Các nhóm này giao nhau. Chỉ 123 câu không bị quy tắc kiểm tra tự động đánh dấu; con số này **không** đồng nghĩa với đã duyệt tính đúng đắn. Phương án một chữ số như `1`, `2`, `3`, `4` được chấp nhận là văn bản hợp lệ.

Ví dụ cần soát thủ công: câu 15 dạng nhận biết hình nón có hai phương án công thức cùng hiện thành `V = πR²h` khi đọc văn bản, do phần phân số ở phương án gốc nằm trong đối tượng Word; không thể nhập bốn lựa chọn chỉ bằng text extraction. Một số lời giải hình cầu cũng mất hệ số phân số trong công thức. Hình phải được so với bản Word, kể cả khi chữ trong đề có vẻ đầy đủ.

Trang kho bài tập dành cho Teacher/Admin có tab **Đề Word** để tra cứu 469 câu theo hình khối, loại và dạng. Tab hiển thị trạng thái duyệt và cảnh báo trích xuất. Việc phân loại lại các câu hỏi cũ trong kho hệ thống đang chờ đối chiếu để tránh gắn nhãn sai.

ImageGen tích hợp không có trong phiên này. Lần thử đầu qua 9router chưa thành công; đường dự phòng hiện đã được sửa và dùng cho đợt duyệt đầu tiên ở phần dưới.

**Cập nhật trong cùng ngày:** alias `gpt-image-2` của 9router đã được chuyển sang backend `cx/gpt-5.6-sol-image` hoạt động. Bridge toàn cục `/Users/haile/.codex/bin/9router_imagegen.py` đã tạo PNG và chỉnh ảnh từ hình tham chiếu thành công qua `/v1/images/generations`. MCP `9router-imagegen` cũng đã vượt qua phép thử gọi tool thật. Đây là kết quả xác nhận đường tạo ảnh, chưa phải duyệt 284 hình trong bộ đề; hình thử chưa được đưa vào kho học sinh.

## Đợt duyệt đầu tiên

Đã đối chiếu và phát hành **15 câu**: 12 câu hình lập phương không có ảnh; câu 1 hình cầu, hình nón và hình trụ có hình. Các phép tính, bốn phương án, đáp án và lời giải của nhóm lập phương đã được kiểm tra; lời giải bị mất công thức khi trích Word được viết lại. Các số mũ và đơn vị được hiển thị đúng dạng. Ba hình được ImageGen dựng lại từ `image1.png` của từng bản Word; đã đối chiếu nhãn, điểm, nét khuất và các đại lượng. Ba PNG có SHA-256 lần lượt `3513497ffefb0792509d7ddd33b01636061e1043e0977b3c9717659ae5d38eab`, `d5620db691049195edc61f40d636a112a3de70568d0919a084a52220c36b9e9a` và `1c4af176e29e6c216bce34b2a3d77f133e084adf0295ee03e6a76c1e34e9428e`, lưu ở `public/images/question-bank/teacher-docx/`. Script xuất bản xác minh hash ảnh trước khi ghi cơ sở dữ liệu.

`src/modules/assessment/domain/teacherDocxApprovedBank.ts` là danh sách duyệt tường minh, khóa theo hash file Word, đáp án và hash ảnh gốc. `pnpm db:seed-approved-teacher-docx` chỉ upsert danh sách này, không thay đổi hay lưu trữ 454 câu còn lại. Cơ sở dữ liệu cục bộ đã có 15 câu `published` và luồng chọn đề có thể lấy được câu mới; production chưa được cập nhật. Lời nhận xét sau bài làm hiện có nhãn **loại/dạng** từ câu Word đã duyệt. Học sinh có thể chọn loại/dạng của các câu Word đã duyệt để tự luyện. Nếu nhóm có 1–9 câu, hệ thống đưa tất cả câu hiện có vào lượt luyện, trộn thứ tự câu và phương án. Nhóm chưa có câu đã duyệt vẫn báo chưa có bộ phù hợp. Câu cũ chưa có nhãn loại/dạng nguồn nên chưa xuất hiện trong bộ lọc này; có thể tự luyện bằng các nhóm kiến thức hiện có.

Tab giáo viên có thể hiển thị ảnh PNG/JPEG gốc qua API chỉ dành cho Teacher/Admin. API đọc DOCX trong `TEACHER_DOCX_SOURCE_DIR` hoặc `~/Downloads`, kiểm tra hash DOCX và từng ảnh trước khi trả về; máy chủ không có các DOCX sẽ trả 404. Ảnh WMF vẫn phải xem trực tiếp trong Word.

Đã chạy đủ 459 test, typecheck và Next build sau thay đổi cho phép lượt tự luyện dưới 10 câu. Kiểm thử tích hợp đã tạo, nộp và chấm lượt một câu theo loại/dạng; điểm hiển thị trên tổng số câu thực tế. OpenNext Cloudflare bundle tạo thành công khi thêm `--dangerouslyUseUnsupportedNextVersion`; lệnh build chuẩn vẫn bị cổng hỗ trợ chặn do dự án đang dùng Next.js 15.5.18. Chưa triển khai production.

Câu lập phương số 2 đang chặn phát hành: đáp án C có `EG` là đường chéo của một mặt, trong khi đề hỏi các đường chéo của khối lập phương; không phương án nào chứa đủ bốn đường chéo khối. Giáo viên cần sửa câu nguồn hoặc xác nhận phương án sửa trước khi duyệt.

Các con số và ghi chú phía trên mô tả trạng thái tiếp nhận ban đầu; đợt duyệt mới không biến các câu còn lại thành nội dung đã xác minh.

## Cập nhật production ngày 30/10/2026

Worker `d83b4229-70d5-45f5-9024-c87de4bbb54f` đang phục vụ tại `hinhhoc3d.pages.dev`. Đã chạy script xuất bản trên Turso `mai-geometry-production` và kiểm tra lại: 15/15 câu Word có trạng thái `published` (12 hình lập phương, mỗi hình nón, trụ, cầu 1 câu); cả 15 có nhãn loại/dạng và 3 câu có ảnh. Tổng bảng `exercise_bank` tăng từ 1.800 lên 1.815 câu, số câu `published` từ 169 lên 184. Tab Đề Word vẫn liệt kê đủ 469 câu nguồn; 454 câu còn lại tiếp tục chờ soát, không được xuất bản cho học sinh.

Chạy lại phần trích xuất bằng Python trong bundled workspace runtime:

```bash
/Users/haile/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3 scripts/import-teacher-docx-bank.py
```

## Chủ sở hữu duyệt bộ đề ngày 31/10/2026

Chủ sở hữu đã duyệt đưa 454 câu còn lại vào kho đề. Việc duyệt nội dung nguồn không khôi phục được công thức Word và ảnh bị mất khi trích văn bản. Đã kiểm tra và bổ sung thêm 96 câu không có ảnh, có đủ bốn phương án và đáp án đối chiếu được; danh sách phát hành thành 111/469 câu. Các câu này giữ phân loại hình khối, loại và dạng theo dòng đầu của Word. Chín file Word trong Downloads vẫn khớp SHA-256 của dữ liệu nguồn.

358 câu còn lại cần hoàn thiện dữ liệu trước khi phát hành: 281 câu có ảnh/đối tượng Word chưa được dựng và đối chiếu (ngoài ba câu đã phát hành), các câu khác có thể thiếu số đo, công thức hoặc phương án dù bộ trích xuất không luôn phát hiện được. Chẳng hạn câu lập phương số 2 có phương án sai như đã ghi, câu lăng trụ tứ giác số 20 mất hai số đo trong đề. Tab Đề Word vẫn liệt kê cả 469 câu và đổi nhãn phần chưa phát hành thành **Cần hoàn thiện dữ liệu** để phân biệt với việc chủ sở hữu đã duyệt bộ đề.

Đã upsert 111 câu vào Turso production và đối chiếu sau ghi: `exercise_bank` có 1.911 câu, trong đó 280 `published`; riêng 111 câu `teacher_docx` đều `published`, có nhãn loại/dạng và đủ bốn phương án. Ba câu có ảnh vẫn dùng ba PNG đã duyệt trước đó. Kiểm thử toàn bộ 460 ca, typecheck, Next build và OpenNext production bundle đạt.

Tiếp tục dựng lại bằng ImageGen hình viên gạch của câu hình hộp chữ nhật số 6, dùng ảnh gốc `image6.png` làm tham chiếu. Đã kiểm tra bốn lỗ, phối cảnh, màu và đáp án B. PNG mới được khóa bằng SHA-256 `6fcf770f257ab241933a5bb65e6ad8c1e784acbf0da2cd8fbe51dac6bb6d1283`. Danh sách phát hành thành 112 câu; còn 357 câu cần hoàn thiện dữ liệu.

Đã seed lại production: tổng 1.912 câu, 281 `published`, trong đó 112 câu Word và bốn câu Word có ảnh. Bản OpenNext tương ứng build đạt và Worker `691850e2-09a7-449e-854f-eaeccce8b683` nhận 100% lưu lượng. Trang chủ trả 200; ảnh mới trả 200 `image/png`.

## Đợt phục hồi dữ liệu tiếp theo

Trình trích xuất hiện đọc công thức OMML theo đúng thứ tự trong DOCX, gồm phân số và chỉ số. Bản JSON vẫn giữ đủ 469 câu, mã câu, hash file nguồn, hash ảnh và nhãn phân loại theo hình khối/loại/dạng. Đã đối chiếu thêm câu chỉ có văn bản và các nhóm dùng đúng cùng ảnh nguồn; danh sách phát hành đạt **219/469 câu**. Trong đó 44 câu có hình được ImageGen dựng lại, khóa bằng SHA-256 của tệp PNG và của ảnh gốc. Các hình mới gồm chóp tứ giác đều, lăng trụ đứng tam giác, lăng trụ đứng tứ giác và chóp tam giác đều; đã so với hình trong Word về nhãn, nét khuất và các đoạn được hỏi.

**250 câu còn lại chưa đủ điều kiện xuất bản** vì ảnh riêng chưa dựng/đối chiếu, công thức hay số đo chưa xác minh, hoặc đề/đáp án gốc có lỗi. Ví dụ: `quadrilateral_prism-031` cho đáp án 4,2 triệu đồng nhưng tính từ đề ra 5 triệu; `quadrilateral_prism-019` có hai phương án trùng; `triangular_prism-030` mô tả lăng trụ tam giác nhưng lại yêu cầu sơn bốn bức tường; `sphere-014` có công thức thể tích chưa khôi phục đầy đủ; `cube-002` thiếu phương án đúng như ghi trên. Các câu này vẫn hiện trong tab Đề Word để giáo viên xem và chỉnh nguồn, nhưng không đi vào lượt luyện của học sinh.

Đã sửa lời giải câu `rectangular_prism-043`, `rectangular_prism-046` và `cylinder-045` khi phần giải nguồn tính/ghi nhầm hoặc lẫn tiêu đề của phần kế tiếp. Kết quả kiểm thử local trước phát hành: 460/460 test và `pnpm typecheck` đạt. Các số production ở đoạn trước chỉ phản ánh lần triển khai gần nhất; cần đối chiếu lại sau khi seed và deploy đợt này.

Đã push commit `8450d8e` và triển khai Worker `1428e2ba-cda7-400f-8c6b-3959008e3776` nhận 100% lưu lượng. Sau khi upsert, Turso production có 2.019 câu, 388 câu `published`; riêng nguồn Word có **219 câu `published`**, trong đó 44 câu có hình. Cả 219 câu có nhãn hình khối, loại và dạng hợp lệ; tám URL hình riêng biệt đều trả 200 `image/png`. Trang chủ production trả 200. Phần 250 câu chưa phát hành tiếp tục hiển thị trong tab Đề Word ở trạng thái cần hoàn thiện dữ liệu.

## Đợt phục hồi bổ sung

Đã tiếp tục đối chiếu ảnh nguồn và dùng ImageGen dựng lại các sơ đồ hình cầu, hình nón, hình trụ và lăng trụ. Danh sách duyệt trong mã nâng lên **245/469 câu**, 69 câu có hình; còn 224 câu cần xử lý. 26 câu mới đều được kiểm tra bốn phương án, đáp án, nhãn trên hình và hash ảnh nguồn. Câu `triangular_prism-049` đã được viết lại đề cho trọn câu hỏi và đơn vị, giữ nguyên số đo/đáp án của Word. Một số câu chưa thể đưa vào bài luyện dù không có ảnh: `triangular_prism-005` và `quadrilateral_prism-005` có hơn một mệnh đề đúng vì hình chữ nhật cũng là hình bình hành; `triangular_prism-030` nói lăng trụ tam giác nhưng bốn bức tường; `quadrilateral_prism-019` trùng phương án; `quadrilateral_prism-031` sai đáp án; `triangular_pyramid-015` có phương án công thức bị hỏng. Các câu cần sửa nguồn này vẫn hiện trong tab Đề Word.

Đợt bổ sung đã push commit `e1362eb`; Worker `a8e66eac-72de-4763-993d-5662efeed06c` nhận 100% lưu lượng. Turso production có 2.045 câu, 414 câu `published`; nguồn Word gồm 245 câu, 69 câu có hình. Toàn bộ 460 test, TypeScript và OpenNext build đạt; ảnh mẫu production trả 200 `image/png`.

Tiếp tục khôi phục 10 câu hình trụ từ các ảnh nguồn riêng. Mỗi ảnh mới được đối chiếu số đo, đơn vị và nét khuất với Word; danh sách mã nguồn nâng lên **255/469 câu**, 79 câu có hình. 214 câu còn lại tiếp tục chờ dựng hình/khôi phục phương án hoặc sửa mâu thuẫn ở đề nguồn.

Đã push commit `07cc9bc`, triển khai Worker `e0f82077-bc78-4a1c-99b8-9e8f953cf0cb` nhận 100% lưu lượng và seed Turso production. Sau ghi, bảng có 2.055 câu, 424 câu `published`; riêng Word có **255 câu**, trong đó 79 câu có hình. Toàn bộ 460 test, TypeScript và OpenNext build đạt; ảnh `cylinder-020.png` trên production trả 200 `image/png`.

## Đợt rà soát tiếp ngày 01/11/2026

Đã đối chiếu thêm 16 câu hình nón từ đợt trước và 95 câu trong đợt này: hình cầu 33, hình trụ 26, hình nón 25 và lăng trụ/chóp 11. Danh sách duyệt trong mã đạt **366/469 câu**, trong đó 190 câu có ảnh dựng bằng ImageGen; **103 câu còn cần hoàn thiện**. Ảnh mới được đối chiếu với bản Word về nhãn, số đo, nét khuất, số lượng vật thể và phép tính. Mỗi câu khóa hash ảnh gốc, file Word, đáp án và PNG đã tạo. Các công thức thể tích hình cầu/hình nón bị mất hệ số `4/3` hoặc `1/3` khi trích Word đã được viết lại trong lời giải phát hành; JSON nguồn vẫn giữ nguyên để truy vết.

Không phát hành các câu có lỗi chưa giải quyết, gồm `sphere-038` (hai phương án trùng), `sphere-042`/`sphere-044` (mất phương án), `sphere-051` (hình ghi đường kính 30 m nhưng đề ghi 12 m), `triangular_prism-017`/`triangular_prism-019` (số đo trên hình và đề/lời giải không khớp), `quadrilateral_prism-011` (đáp án có đường chéo AC thay cho cạnh đáy), `quadrilateral_prism-025` (đề ghi đáy vuông nhưng hình thang), `square_pyramid-015` (mặt bên vừa được gọi là tam giác đều cạnh 20 cm vừa có đường cao 22,4 cm), và những câu đã ghi ở phần trước. Các câu này tiếp tục hiện trong tab Đề Word để sửa nguồn. Đã chạy đủ 460 test và TypeScript sau khi bổ sung 366 câu; số production cần đối chiếu lại sau khi deploy/seed.

Đã push commit `87f50a2`, triển khai Worker `939b51b7-81f6-4665-83f1-a5b75257d083` nhận 100% lưu lượng và seed Turso production: tổng 2.166 câu, 535 `published`, trong đó 366 câu Word và 190 câu Word có ảnh. Ảnh mới trên production và trang chủ trả 200. Tiếp tục soát và bổ sung 16 câu lập phương/hộp chữ nhật và 5 câu vật thể thực tế có hình minh họa khớp đề; danh sách local nâng lên **387/469**, 211 câu có hình và còn 82 câu. Các sơ đồ khối không có nhãn đỉnh dù đề hỏi đỉnh, cũng như hình hộp chữ nhật dùng cho đề hình lập phương, được giữ lại để chỉnh hình trước khi duyệt.

Đã push commit `8a7c682` và triển khai Worker `bd9ac422-a71a-45e7-9114-9e82771abab6` nhận 100% lưu lượng. Turso production có 2.187 câu, 556 `published`; riêng Word có **387 câu**, trong đó **211 câu có ảnh**. Trang chủ và ảnh mới trả 200. Danh sách từng câu còn cần sửa/đối chiếu nằm ở `docs/TEACHER_DOCX_PENDING_2026-11-01.md`.

## Rà soát 82 câu còn lại ngày 01/11/2026

Đã khôi phục 47 câu từ Content Control trong DOCX, công thức/phương án WMF và hình gốc được dựng lại bằng ImageGen. Danh sách local đạt **434/469 câu**, 256 câu có hình. Câu `rectangular_prism-030` không có dòng đáp án nhưng lời giải Word tính rõ 3 070 viên, trùng phương án A; đã ghi nhận nguồn xác định đáp án. 35 câu còn lại có lỗi/mâu thuẫn đề gốc hoặc thiếu lựa chọn hình, được giữ ngoài bài luyện; lý do từng câu ở `docs/TEACHER_DOCX_PENDING_2026-11-01.md`.

Đã kiểm mã băm của cả chín DOCX gốc và mọi PNG thuộc 434 câu được duyệt. TypeScript, 460/460 test và OpenNext production build đều đạt. Số production cần cập nhật sau deploy và seed.

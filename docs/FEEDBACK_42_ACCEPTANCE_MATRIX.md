# Ma trận nghiệm thu 42 yêu cầu từ DOCX

> Nguồn chính: `feedback/NHUNG LOI CAN SUA TRANG WEB.docx`, bao gồm toàn bộ ảnh chú thích nhúng trong tài liệu.
> Vertical slice: bài **Hình hộp chữ nhật**.
> Cập nhật implementation local: 26/08/2026, lesson revision 4, schema migration `0022`.
> Evidence hiện tại: `artifacts/acceptance/local-implementation-2026-08-26/rectangular-prism/`.

Quy ước trạng thái:

- `implemented`: đã nằm trong code/content canonical và có test tự động; còn thiếu một phần review trực quan, audio hoặc production sign-off.
- `verified-local`: đã chạy qua browser với DB/tài khoản audit local và có artifact; chưa đồng nghĩa `verified` production.
- `in-progress`: đã có nền tảng dùng chung nhưng chưa hoàn tất đủ phạm vi yêu cầu.
- `verified`: chỉ dùng sau khi đạt toàn bộ điều kiện nghiệm thu ở mục 1 bên dưới.

## 1. Cách dùng ma trận

Ma trận này biến feedback bằng chữ và ảnh thành điều kiện có thể kiểm thử. Một dòng chỉ được chuyển sang `verified` khi:

1. Thay đổi đã nằm trong code/content canonical, không phải chỉ sửa lớp hiển thị tạm.
2. Test tương ứng qua trên production build với DB audit sạch.
3. Có đủ artifact theo cột “Bằng chứng”.
4. Công thức/hình/audio đã qua review toán học và sư phạm nếu có liên quan.
5. Evidence ghi commit, schema version, content revision, viewport và ngày chạy.

### Mã bằng chứng

| Mã | Ý nghĩa | Artifact tối thiểu |
|---|---|---|
| `DOM/E2E` | Cấu trúc DOM, text, route và tương tác | Playwright assertion/report |
| `VIS` | Bố cục và trạng thái nhìn thấy | Screenshot/diff ở viewport quy định |
| `3D` | Hình dạng, camera, nhãn, cạnh khuất, tham số | Scene assertion + ảnh/video ba góc nhìn |
| `CONTENT` | Tính đúng toán học/sư phạm | Review record gắn content hash |
| `AUDIO` | Lời thuyết minh khớp text/công thức | Transcript diff + playback review |
| `DATA` | API, DB, activity kind, privacy | Integration test + query report |
| `A11Y` | Keyboard, focus, ARIA, contrast, reduced motion | Automated scan + manual checklist |

## 2. Điều kiện xuyên suốt ngoài 42 số thứ tự

| ID | Yêu cầu bắt buộc | Tiêu chí nghiệm thu | Bằng chứng | Trạng thái |
|---|---|---|---|---|
| G-01 | Cạnh thấy/cạnh khuất đúng khi xoay | Cạnh thấy nét liền; cạnh khuất nét đứt theo camera. Hình cong chỉ dùng cung khuất/đường phụ có nghĩa, không tạo cạnh giả. | `3D`, `VIS`, `CONTENT` | `implemented` |
| G-02 | Không tràn ngang toàn trang | 375/768/1024/1440 không có page-level horizontal overflow; 320 là safety; 390/820 là smoke. Carousel chủ ý phải có affordance và không kéo cả trang. | `DOM/E2E`, `VIS`, `A11Y` | `verified-local` |
| G-03 | Mọi mô hình hộp là hình hộp chữ nhật đúng | 3D, hình khai triển toàn phần và hình khai triển xung quanh dùng ba kích thước độc lập `a,b,c`; không biến thành hình lập phương/sáu mặt vuông bằng nhau. | `3D`, `VIS`, `CONTENT` | `verified-local` |
| G-04 | Bố cục desktop ưu tiên nội dung học | Hero/dashboard và mô hình đại diện nằm hợp lý trong viewport đầu; không cần cuộn qua khối trang trí lớn mới thấy bài học. | `VIS`, `DOM/E2E` | `verified-local` |
| G-05 | Áp dụng cấu trúc cho 8 hình còn lại | Sau khi hình hộp chữ nhật đạt 42/42, dùng cùng contract, chuẩn UI/a11y/evidence cho 8 hình; không copy nội dung hình hộp. | `DOM/E2E`, `VIS`, `3D`, `CONTENT`, `AUDIO`, `DATA` | `in-progress` |

## 3. Nhóm A — Tên gọi, điều hướng và hero

| # | Yêu cầu từ feedback | Tiêu chí nghiệm thu cụ thể | Khu vực triển khai dự kiến | Bằng chứng | Trạng thái |
|---:|---|---|---|---|---|
| 1 | Đổi `HÌNH HỌC 3D` thành `HÌNH KHỐI TRONG THỰC TIỄN` | Không còn chuỗi cũ ở dashboard/navigation tương ứng; tên mới hiển thị đầy đủ ở mobile và desktop. | Dashboard/mobile chrome/navigation copy | `DOM/E2E`, `VIS` | `verified-local` |
| 2 | Đổi mục luyện tập thành `HÔM NAY LUYỆN TẬP GÌ` | Đúng chính tả, dấu và hierarchy; link tới luồng luyện tập đúng role. | Dashboard navigation/card | `DOM/E2E`, `VIS` | `verified-local` |
| 3 | Đổi mục kiểm tra thành `HÔM NAY KIỂM TRA GÌ` | Đúng chính tả, dấu và hierarchy; link tới luồng kiểm tra đúng role. | Dashboard navigation/card | `DOM/E2E`, `VIS` | `verified-local` |
| 4 | Hiển thị `TOÁN 7` | Nhãn lớp/môn thống nhất, không còn biến thể gây nhầm ở cùng ngữ cảnh. | Dashboard/header metadata | `DOM/E2E`, `VIS` | `verified-local` |
| 5 | Bỏ dòng phụ đề dưới tên bài | Subtitle cũ không còn trong DOM; khoảng trống được thu gọn, không để vùng rỗng. | Lesson shell/player header | `DOM/E2E`, `VIS` | `verified-local` |
| 6 | Mô hình đại diện đúng và cân giữa | Hiển thị đúng cuboid, không phải cube; camera auto-fit, không quá nhỏ/lệch; nhãn không bị cắt. | `Scene3D`, lesson hero/geometry lab | `3D`, `VIS`, `CONTENT` | `verified-local` |

## 4. Nhóm B — Bảy mục bài học

| # | Yêu cầu từ feedback | Tiêu chí nghiệm thu cụ thể | Khu vực triển khai dự kiến | Bằng chứng | Trạng thái |
|---:|---|---|---|---|---|
| 7 | Mục 1: `KHÁM PHÁ CÁC YẾU TỐ CƠ BẢN` | Nhãn đúng; route/deep link và selected state đúng; không dùng tên cũ. | Journey contract, lesson shell | `DOM/E2E`, `VIS`, `A11Y` | `verified-local` |
| 8 | Mục 2: `HÌNH THÀNH CÔNG THỨC` | Nhãn đúng; mở đúng nội dung hình thành công thức. | Journey contract, lesson shell | `DOM/E2E`, `VIS`, `A11Y` | `verified-local` |
| 9 | Mục 3: `GHI NHỚ CÔNG THỨC` | Nhãn đúng; mở đúng formula summary/audio. | Journey contract, lesson shell | `DOM/E2E`, `VIS`, `A11Y` | `implemented` |
| 10 | Mục 4: `VÍ DỤ MINH HỌA – LUYỆN TẬP` | Một mục điều hướng, bên trong có hai tab ngang hàng; giữ được deep link/tab state. | Journey contract, examples/practice tabs | `DOM/E2E`, `VIS`, `A11Y` | `verified-local` |
| 11 | Mục 5: `THỰC HÀNH TẠO HÌNH KHỐI CƠ BẢN` | Chỉ là hướng dẫn/tự kiểm tra, không có upload/submission. | Basic build component | `DOM/E2E`, `VIS`, `DATA` | `verified-local` |
| 12 | Mục 6: `THỰC HÀNH TẠO SẢN PHẨM THỰC TẾ` | Chứa hướng dẫn dự án và ảnh từng bước, không nhúng form nộp. | Real-product guide | `DOM/E2E`, `VIS`, `CONTENT` | `verified-local` |
| 13 | Mục 7: `SẢN PHẨM SÁNG TẠO CỦA HỌC SINH` | Workspace riêng tư: upload/xem/sửa bài của chính user, gắn dự án mục 6; không gallery công khai. | Student-products workspace, practical API/service | `DOM/E2E`, `VIS`, `DATA`, `A11Y` | `verified-local` |

## 5. Nhóm C — Mục 1: Khám phá

| # | Yêu cầu từ feedback | Tiêu chí nghiệm thu cụ thể | Khu vực triển khai dự kiến | Bằng chứng | Trạng thái |
|---:|---|---|---|---|---|
| 14 | Thay panel khám phá theo nội dung DOCX | Có tiêu đề/hướng dẫn ngắn; chọn riêng đỉnh, cạnh, đường chéo, mặt; trạng thái chọn/không chọn rõ và không chỉ bằng màu. Kết luận đúng: 6 mặt chữ nhật, 8 đỉnh, 12 cạnh, 4 đường chéo không gian, các cạnh bên song song và bằng nhau. | Curriculum content, lesson explorer, geometry layers | `DOM/E2E`, `VIS`, `3D`, `CONTENT`, `A11Y` | `verified-local` |
| 15 | Sắp lại control và bỏ thông số mặc định sai | Thứ tự control: audio → 3D → xoay → `HIỂN THỊ`; bỏ dòng mặc định `a=1, b=1, h=1`; icon có accessible name và hit area ≥44 px. | Lesson toolbar, geometry control state | `DOM/E2E`, `VIS`, `A11Y` | `verified-local` |

## 6. Nhóm D — Mục 2: Hình thành công thức

| # | Yêu cầu từ feedback | Tiêu chí nghiệm thu cụ thể | Khu vực triển khai dự kiến | Bằng chứng | Trạng thái |
|---:|---|---|---|---|---|
| 16 | Đúng tiêu đề và hướng dẫn hình thành công thức | Nội dung mở đầu ngắn, nói rõ nhiệm vụ quan sát/khai triển/suy luận; không giữ copy cũ không liên quan. | Curriculum content, formula discovery panel | `DOM/E2E`, `CONTENT`, `VIS` | `verified-local` |
| 17 | Nhãn bước là `Bước n` | Mọi bước đánh số nhất quán, thứ tự đọc màn hình đúng; không dùng nhãn khó hiểu. | Shared formula-step component | `DOM/E2E`, `VIS`, `A11Y` | `verified-local` |
| 18 | Dẫn dắt diện tích xung quanh bằng khai triển đúng | Hoạt cảnh mở 6 mặt; phân biệt 2 đáy và 4 mặt bên; bốn mặt bên ghép thành chữ nhật dài `2(a+b)`, rộng `c`; suy ra `Sxq=2(a+b)c`. | Geometry experiment, net model, content | `3D`, `VIS`, `CONTENT`, `DOM/E2E` | `implemented` |
| 19 | Dùng `c`, không dùng `h` trong bài này | Xóa `2(a+b)h`; text và audio kết thúc đúng nghĩa “nhân với c”, không đọc `h` hoặc “huyền”. | Formula content/narration/audio | `DOM/E2E`, `CONTENT`, `AUDIO` | `implemented` |
| 20 | Bỏ panel thể tích cũ | Panel/scene/copy cũ không còn trong DOM và bundle nội dung bài; không để duplicate heading hoặc khoảng rỗng. | Formula discovery player/content | `DOM/E2E`, `VIS` | `verified-local` |
| 21 | Thay bằng mô hình và nội dung thể tích đúng | Cuboid có ba kích thước độc lập; giải thích lớp/khối đơn vị hợp lý; công thức `V=abc`; audio đọc “a nhân b nhân c”. | Volume experiment, content, narration/audio | `3D`, `VIS`, `CONTENT`, `AUDIO` | `implemented` |

## 7. Nhóm E — Mục 3: Ghi nhớ công thức

Điều kiện `G-03` áp dụng đặc biệt tại đây: mọi thumbnail 3D, khai triển toàn phần và khai triển xung quanh phải là hình hộp chữ nhật, không phải hình lập phương.

| # | Yêu cầu từ feedback | Tiêu chí nghiệm thu cụ thể | Khu vực triển khai dự kiến | Bằng chứng | Trạng thái |
|---:|---|---|---|---|---|
| 22 | Bỏ block giải thích cũ | Block bị chú thích bỏ không còn trong DOM; spacing được tái cân chỉnh. | Formula-memory component/content | `DOM/E2E`, `VIS` | `verified-local` |
| 23 | Ghi nhớ đúng `Sxq=2(a+b)c` | Formula render đúng KaTeX/text fallback; audio khớp; ký hiệu có giải thích. | Formula registry/narration | `CONTENT`, `AUDIO`, `DOM/E2E` | `implemented` |
| 24 | Ghi nhớ đúng `V=abc` | Formula render đúng; audio khớp; không lẫn `h`; có đơn vị khối. | Formula registry/narration | `CONTENT`, `AUDIO`, `DOM/E2E` | `implemented` |
| 25 | Ghi chú đúng ký hiệu và đơn vị | Nêu rõ `a`: chiều dài, `b`: chiều rộng, `c`: chiều cao; các kích thước dùng cùng đơn vị; diện tích dùng đơn vị vuông, thể tích dùng đơn vị khối. | Formula note/content | `CONTENT`, `DOM/E2E`, `AUDIO` | `implemented` |

## 8. Nhóm F — Mục 4: Ví dụ minh họa – Luyện tập

| # | Yêu cầu từ feedback | Tiêu chí nghiệm thu cụ thể | Khu vực triển khai dự kiến | Bằng chứng | Trạng thái |
|---:|---|---|---|---|---|
| 26 | Thay layout bài tập cũ bằng hai tab ngang hàng | `Ví dụ minh họa` và `Luyện tập` dùng ARIA tabs chuẩn; keyboard Arrow/Home/End; tab active rõ; không render hai luồng chồng nhau. | Shared examples/practice tabs | `DOM/E2E`, `VIS`, `A11Y` | `verified-local` |
| 27 | Có 5 ví dụ chi tiết và bài tập ứng dụng | Năm ví dụ dựa trên nội dung cung cấp/SGK, tăng dần độ khó, có lời giải từng bước, đơn vị và tình huống thực tế; tab luyện tập có tập câu tương ứng. | Rectangular-prism examples/question content | `CONTENT`, `DOM/E2E`, `DATA` | `verified-local` |
| 28 | Bỏ control/block cũ được đánh dấu | Không còn control dư hoặc block lặp; hành động còn lại có mục đích và accessible name. | Example player/UI | `DOM/E2E`, `VIS`, `A11Y` | `verified-local` |
| 29 | Mỗi ví dụ có mô hình 3D riêng | Mỗi ví dụ tạo scene với đúng `a,b,c` của đề; camera fit; model không được tái dùng tham số mặc định. | Example model factory/viewer | `3D`, `VIS`, `CONTENT` | `verified-local` |
| 30 | Bỏ block cũ tiếp theo được đánh dấu | Block không còn trong DOM; không còn nội dung duplicate hoặc CTA lạc chỗ. | Example content/UI | `DOM/E2E`, `VIS` | `verified-local` |
| 31 | Bỏ panel cũ; ví dụ 2–5 xử lý giống ví dụ 1 | Cùng một component/contract cho cả năm ví dụ; mỗi ví dụ có dữ kiện, mô hình, bước giải và đáp số riêng. | Shared worked-example component | `DOM/E2E`, `VIS`, `3D`, `CONTENT` | `verified-local` |
| 32 | Bỏ CTA/card luyện tập cuối trang | Không có card/CTA luyện tập lặp ở đáy; luyện tập chỉ nằm trong tab thứ hai; deep link tới đúng tab. | Lesson example/practice layout | `DOM/E2E`, `VIS`, `A11Y` | `verified-local` |

## 9. Nhóm G — Mục 5: Tạo hình khối cơ bản

| # | Yêu cầu từ feedback | Tiêu chí nghiệm thu cụ thể | Khu vực triển khai dự kiến | Bằng chứng | Trạng thái |
|---:|---|---|---|---|---|
| 33 | Tiêu đề `TẠO HÌNH HỘP CHỮ NHẬT CƠ BẢN` | Đúng text, hierarchy và title case thống nhất; không dùng tên dự án sáng tạo. | Basic build guide/content | `DOM/E2E`, `VIS` | `verified-local` |
| 34 | Bỏ thống kê thời gian/số bước cũ | Không còn time/step metrics được chú thích bỏ; layout không để placeholder trống. | Basic build header | `DOM/E2E`, `VIS` | `verified-local` |
| 35 | Bước ngắn và không có tai dán | Hướng dẫn chia thành bước ngắn; hình khai triển đúng cuboid; không vẽ/nhắc “tai dán”; ảnh và text cùng kích thước. | Basic build content/assets | `CONTENT`, `VIS`, `DOM/E2E` | `verified-local` |
| 36 | Bỏ note bar cũ | Note bar được chú thích không còn trong DOM; nếu thông tin cần giữ phải đặt đúng ngữ cảnh và được duyệt lại. | Basic build UI/content | `DOM/E2E`, `VIS`, `CONTENT` | `verified-local` |
| 37 | Bỏ chức năng nộp bài ở mục 5 | Không có file input, upload CTA, submission mutation hoặc API request; server cũng từ chối `basic_build`. Bản ghi legacy chỉ đọc. | Basic build UI, practical API/service/schema adapter | `DOM/E2E`, `DATA`, `A11Y` | `verified-local` |

## 10. Nhóm H — Mục 6: Sản phẩm thực tế

| # | Yêu cầu từ feedback | Tiêu chí nghiệm thu cụ thể | Khu vực triển khai dự kiến | Bằng chứng | Trạng thái |
|---:|---|---|---|---|---|
| 38 | Bỏ header/metrics block cũ | Không còn block time/steps/metrics được chú thích; mở đầu đi thẳng vào mục tiêu sản phẩm. | Real-product guide header | `DOM/E2E`, `VIS` | `verified-local` |
| 39 | Hướng dẫn ngắn, mỗi bước có hình đúng | Mỗi bước có một hành động rõ, ảnh riêng đúng hình hộp chữ nhật và đúng trạng thái bước; alt text đầy đủ. | Real-product content/assets | `CONTENT`, `VIS`, `DOM/E2E`, `A11Y` | `verified-local` |
| 40 | Bỏ note bar cũ | Không còn note bar được đánh dấu; không để nội dung trùng hoặc gây phân tán. | Real-product guide UI | `DOM/E2E`, `VIS` | `verified-local` |
| 41 | Bỏ panel nộp bài nhúng trong mục 6 | Không có upload form/file input/submission CTA trong mục 6; chỉ dẫn người học sang mục 7 bằng navigation chuẩn nếu cần. | Real-product guide, lesson navigation | `DOM/E2E`, `VIS`, `DATA`, `A11Y` | `verified-local` |

## 11. Nhóm I — Mục 7: Sản phẩm sáng tạo của học sinh

| # | Yêu cầu từ feedback | Tiêu chí nghiệm thu cụ thể | Khu vực triển khai dự kiến | Bằng chứng | Trạng thái |
|---:|---|---|---|---|---|
| 42 | Nộp sản phẩm của mục 6, không nhận bài mục 5 | Workspace lấy project nguồn từ `real-product`; server reject `basic_build`; user chỉ xem/quản lý submission của mình; media private; không gallery trẻ em công khai. Có pending/progress/success/error/retry và chặn submit trùng. | Student-products workspace, practical route/service/repository/storage | `DOM/E2E`, `VIS`, `DATA`, `A11Y` | `verified-local` |

## 12. Mapping sang work package

| Nhóm requirement | Work package chính | Phụ thuộc |
|---|---|---|
| 1–6 | 3.1, 3.11 | Lesson shell, dashboard naming, viewer profile |
| 7–13 | 2.1–2.6 | ADR contract và progress adapter |
| 14–15 | 3.2, 3.11 | Geometry layer registry và accessible toolbar |
| 16–21 | 3.3–3.4 | Canonical formula content, net/volume experiments |
| 22–25 | 3.5 | Formula registry + narration/audio pipeline |
| 26–32 | 2.3, 3.6–3.7 | Accessible tabs, typed grading, example model factory |
| 33–37 | 2.4, 3.8 | Basic-build read-only contract + server guard |
| 38–41 | 2.5, 3.9 | Real-product guide contract |
| 42 | 2.6, 3.10 | Private submission workspace + storage/privacy controls |
| G-01–G-05 | 3.11, Giai đoạn 4 | Viewer architecture + rollout gates |

## 13. Bộ E2E tối thiểu cho 42 mục

1. Đăng nhập bằng học sinh audit, mở bài hình hộp chữ nhật trực tiếp.
2. Xác nhận 4 nhãn dashboard mới và không có subtitle cũ.
3. Chuyển qua 7 mục bằng keyboard; xác nhận URL, focus và selected state.
4. Ở mục 1, chọn lần lượt đỉnh/cạnh/đường chéo/mặt và kiểm tra kết luận.
5. Xoay mô hình đến ba góc nhìn, chụp cạnh thấy/khuất và nhãn.
6. Ở mục 2, chạy tuần tự các bước khai triển/diện tích/thể tích và so công thức.
7. Phát audio, thu transcript và so với text canonical.
8. Ở mục 4, đổi hai tab bằng Arrow/Home/End; mở đủ năm ví dụ và so tham số model.
9. Làm các case luyện tập: đúng, sai, số thập phân dấu phẩy, biểu thức tương đương, đơn vị sai và input trống.
10. Ở mục 5, xác nhận không có upload và không phát request mutation.
11. Ở mục 6, xác nhận chỉ có hướng dẫn; mỗi bước có asset/alt đúng và không có submission panel.
12. Ở mục 7, upload bài real-product; xác nhận basic-build bị server reject và tài khoản học sinh khác không đọc được media.
13. Lặp visual pass tại 375/768/1024/1440; kiểm tra overflow tại 320.
14. Lặp smoke với reduced motion và WebGL fallback.

## 14. Quy tắc lưu evidence

Đề xuất cấu trúc artifact cho mỗi lần chạy:

```text
artifacts/acceptance/<commit>/<content-revision>/rectangular-prism/
  run-manifest.json
  dom-e2e/
  visual/375/
  visual/768/
  visual/1024/
  visual/1440/
  geometry-3d/
  content-review/
  audio-review/
  data-privacy/
  accessibility/
```

`run-manifest.json` phải chứa commit SHA, schema version, content revision/hash, browser, OS, viewport, seed hash, thời điểm chạy và danh sách requirement IDs. Không dùng screenshot rời không xác định được phiên bản làm bằng chứng nghiệm thu.

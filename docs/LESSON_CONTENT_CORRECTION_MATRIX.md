# Ma trận hiệu chỉnh nội dung, hình minh họa và bài tập cho 9 bài

> Ngày lập: 2026-08-26
> Trạng thái: `planning-baseline`
> Phạm vi: nội dung canonical, mô hình 3D, hình khai triển, ví dụ, luyện tập, thực hành, audio và review dữ liệu.

## 1. Mục tiêu

Tài liệu này quy định nội dung đích cho 9 bài hình khối. Nó dùng các tệp DOCX trong `feedback/` làm nguồn yêu cầu và dùng tính đúng toán học làm điều kiện cao nhất. Mọi bài phải dùng cùng contract 7 mục được mô tả trong [kế hoạch tổng](./NEXT_IMPLEMENTATION_MASTER_PLAN.md), nhưng dữ liệu, mô hình, công thức và hoạt cảnh phải riêng theo từng hình.

Không coi ảnh chụp trong DOCX là asset production. Ảnh chú thích được dùng để hiểu yêu cầu; asset cuối phải được dựng lại chính xác, trực quan, có alt text, provenance và kiểm thử.

## 2. Content model canonical đề xuất

Mỗi lesson nên có một content object có version, thay vì để text/công thức/audio/scene rải rác và dễ lệch nhau:

```text
LessonContent
  metadata
    lessonKey, title, grade, revision, sourceRefs, reviewers
  notation
    symbols, meanings, units
  geometryFacts
    vertices, edges, faces, base, lateralFaces, specialSegments
  formulas
    id, expression, spokenText, conditions, unitKind
  sections
    explore
    formulaDiscovery
    formulaMemory
    examplesPractice
    basicBuild
    realProduct
    studentProducts
  workedExamples[]
    prompt, parameters, sceneProfile, solutionSteps, answer, unit
  questionRefs[]
  sceneProfiles[]
    dimensions, camera, labels, layers, hiddenLinePolicy
  assets[]
    assetId, purpose, source, license, alt, revision
  narration
    transcript, voiceAsset, formulaCueIds
  approvals
    mathReview, pedagogyReview, mediaReview, revisionHash
```

Các component chỉ đọc từ object canonical. Audio transcript, formula card, worked example và scene assertions phải dẫn về cùng ID dữ liệu; không copy chuỗi công thức ở nhiều file.

## 3. Quy tắc chung cho cả 9 bài

### 3.1. Cấu trúc nội dung

1. `Khám phá các yếu tố cơ bản`: tương tác đúng các thành phần đặc trưng của hình.
2. `Hình thành công thức`: dùng hoạt cảnh/khai triển/cắt ghép/thực nghiệm phù hợp để suy luận, không chỉ trình bày đáp án.
3. `Ghi nhớ công thức`: tóm tắt ký hiệu, công thức, điều kiện và đơn vị.
4. `Ví dụ minh họa – Luyện tập`: hai tab ARIA ngang hàng; mục tiêu chuẩn hóa là 5 ví dụ có mô hình riêng và một tập luyện tương ứng.
5. `Thực hành tạo hình khối cơ bản`: hướng dẫn ngắn, chỉ đọc/tự kiểm tra, không nộp bài.
6. `Thực hành tạo sản phẩm thực tế`: dự án ứng dụng với ảnh đúng từng bước, không nhúng form nộp.
7. `Sản phẩm sáng tạo của học sinh`: workspace riêng tư để nộp dự án của mục 6 và quản lý bài của chính mình.

### 3.2. Ký hiệu và đơn vị

- Mỗi ký hiệu chỉ mang một nghĩa trong một bài.
- Khi một hình có nhiều loại chiều cao, dùng tên nội bộ phân biệt như `prismHeight`, `triangleAltitude`, `pyramidHeight`, `slantHeight`; UI mới ánh xạ sang `h`, `l` theo quy ước đã nêu.
- Mọi kích thước trong một phép tính phải cùng đơn vị hoặc có bước đổi đơn vị rõ.
- Diện tích ghi đơn vị vuông; thể tích ghi đơn vị khối.
- `π` dùng nhất quán; nếu dùng giá trị gần đúng phải nêu quy tắc làm tròn.
- Lời giải phải có dữ kiện → công thức → thay số → tính → đáp số có đơn vị.

### 3.3. Hình 3D, đường nét và nhãn

- Camera tính theo bounding box và viewport; hình nón/hình cầu không được quá nhỏ so với khung.
- Đỉnh/cạnh/mặt được chọn phải có state selected/unselected không chỉ bằng màu.
- Đường khuất thay đổi theo camera; không phủ tất cả nét đứt với `depthTest=false`.
- Nhãn dùng anchor/profile riêng theo hình, tránh chồng mặt trong suốt hoặc ký hiệu khác.
- Tắt layer phụ mặc định; chỉ bật đường cao, đường chéo, bán kính, đường sinh khi bước học yêu cầu.
- Axis gizmo nếu giữ lại phải có nhãn và mục đích; nếu không hỗ trợ nhiệm vụ học thì bỏ khỏi lesson viewer.
- Có DOM summary mô tả hình và fallback SVG/DOM khi WebGL lỗi hoặc bị tắt.

### 3.4. Hình khai triển

- Chỉ dùng net cho hình có cách trình bày khai triển phù hợp.
- Net phải đúng số mặt, loại mặt, kích thước cạnh ghép và topology.
- Không dùng một ảnh net chung cho nhiều hình nếu kích thước/cấu trúc khác.
- Hình cầu không có net phẳng chính xác; không tạo hình khai triển giả.
- Với hình nón, net mặt xung quanh là một hình quạt có bán kính bằng đường sinh và độ dài cung bằng chu vi đáy.

### 3.5. Ví dụ và luyện tập

- Mỗi ví dụ có `sceneProfile` riêng và parameter assertions.
- Năm nhóm ví dụ ưu tiên: nhận biết, tính trực tiếp, nhiều bước, bài toán ngược và ứng dụng thực tế.
- Không dùng cùng số liệu chỉ đổi câu chữ.
- Distractor phải phản ánh lỗi học sinh thường gặp, không ngẫu nhiên vô nghĩa.
- Grading phân loại numeric/formula/unit/text; input trống luôn sai.
- Feedback sai phải chỉ rõ bước cần xem lại, không chỉ báo “Sai”.

### 3.6. Audio

- Transcript là nguồn canonical trước khi tạo audio.
- Công thức được đọc đúng ký hiệu và theo cùng thứ tự text.
- Không lẫn `h`, `c`, “chiều cao”, “đường cao”, “đường sinh” hoặc “cạnh huyền”.
- Mỗi audio asset gắn `formulaCueId`/`contentRevision`; content đổi thì audio approval cũ hết hiệu lực.
- Có text transcript cho người không nghe audio và control có accessible name.

## 4. Hình hộp chữ nhật

**Nguồn:** `feedback/HÌNH HỘP CHỮ NHẬT.docx` và 42 yêu cầu chi tiết trong `NHUNG LOI CAN SUA TRANG WEB.docx`.

| Hạng mục | Nội dung đích |
|---|---|
| Ký hiệu | `a`: chiều dài, `b`: chiều rộng, `c`: chiều cao; cùng đơn vị |
| Yếu tố | 6 mặt đều là hình chữ nhật; 8 đỉnh; 12 cạnh; 4 đường chéo không gian; các cạnh bên song song và bằng nhau |
| Diện tích xung quanh | `Sxq = 2(a+b)c` |
| Diện tích toàn phần | `Stp = 2(ab+ac+bc)` |
| Thể tích | `V = abc` |
| Net toàn phần | 6 hình chữ nhật: 2 mặt `a×b`, 2 mặt `a×c`, 2 mặt `b×c`; không phải 6 hình vuông bằng nhau |
| Net xung quanh | 4 mặt bên ghép thành hình chữ nhật dài `2(a+b)`, rộng `c` |
| Cảnh 3D | Ba kích thước độc lập, camera cân giữa, nhãn a/b/c đúng cạnh, cạnh khuất đúng khi xoay |

### Năm ví dụ đích

1. Nhận biết yếu tố và đọc kích thước từ mô hình.
2. Tính `Sxq` cho một hộp có `a,b,c` cho trước.
3. Tính `Stp`/lượng vật liệu của hộp kín, phân biệt với hộp không nắp.
4. Tính thể tích/sức chứa sau khi đổi đơn vị.
5. Bài toán ngược hoặc ứng dụng: biết thể tích và hai kích thước để tìm kích thước còn lại, rồi kiểm tra tính hợp lý.

### Thực hành

- Basic build: tạo mô hình hộp chữ nhật từ net đúng; bước ngắn; không tai dán trong hình/instructions; không upload.
- Real product: hộp đựng/bao bì hoặc mô hình vật dụng dạng hộp với kích thước đo được; mỗi bước có ảnh riêng đúng.
- Student products: chỉ nộp sản phẩm real-product, private-by-default.

### Lỗi phải loại bỏ

- Dùng `h` thay `c` trong `Sxq` hoặc narration.
- Mô hình/net là cube.
- Panel thể tích cũ, block giải thích/CTA/note/stats bị DOCX yêu cầu bỏ.
- Một model mặc định cho cả năm ví dụ.
- Submission ở basic build hoặc nhúng trong real-product guide.

### Gate

Phải đạt 42/42 mục trong [ma trận nghiệm thu](./FEEDBACK_42_ACCEPTANCE_MATRIX.md) trước khi rollout bài khác.

## 5. Hình lập phương

**Nguồn:** `feedback/HÌNH LẬP PHƯƠNG (7 mục).docx`.

| Hạng mục | Nội dung đích |
|---|---|
| Ký hiệu | Cạnh `a` |
| Yếu tố | 6 mặt vuông bằng nhau; 8 đỉnh; 12 cạnh bằng nhau; 4 đường chéo không gian bằng nhau |
| Diện tích xung quanh | `Sxq = 4a²` |
| Diện tích toàn phần | `Stp = 6a²` |
| Thể tích | `V = a³` |
| Net | 6 hình vuông bằng nhau, dùng một net hợp lệ và kiểm tra cạnh ghép |
| Cảnh 3D | Không bật đồng thời mọi đường chéo mặc định; layer đường chéo chỉ hiện khi khám phá nội dung đó |

### Năm ví dụ đích

1. Nhận biết đỉnh/cạnh/mặt và cạnh bằng nhau.
2. Tính diện tích xung quanh từ cạnh.
3. Tính diện tích toàn phần/vật liệu hộp kín.
4. Tính thể tích và đổi đơn vị.
5. Tìm cạnh từ thể tích hoặc so sánh hai khối lập phương.

### Sửa nội dung/UX

- Không dùng `Stp` trong ví dụ trước khi phần ghi nhớ/hình thành đã dạy công thức đó.
- Giảm rối do đường chéo nét đứt; chỉ bật đúng nhiệm vụ.
- Ví dụ thực tế phải là vật thể gần dạng lập phương, không gọi mọi hộp chữ nhật là lập phương.
- Mọi gợi ý chia sẻ qua kênh công khai/Zalo phải được thay bằng workspace riêng tư của mục 7; phản hồi phụ huynh không làm lộ media trẻ em.

## 6. Lăng trụ đứng tam giác

**Nguồn:** `feedback/HÌNH LĂNG TRỤ ĐỨNG TAM GIÁC.docx`.

| Hạng mục | Nội dung đích |
|---|---|
| Yếu tố | 2 đáy là hai tam giác bằng nhau và song song; 3 mặt bên là hình chữ nhật; 6 đỉnh, 9 cạnh, 5 mặt |
| Ký hiệu | Chu vi đáy `Pđ`, diện tích đáy `Sđ`, chiều cao lăng trụ `h`; phân biệt với đường cao của tam giác đáy |
| Diện tích xung quanh | `Sxq = Pđ·h` |
| Diện tích toàn phần | `Stp = Sxq + 2Sđ` |
| Thể tích | `V = Sđ·h` |
| Net | 2 tam giác bằng nhau + 3 hình chữ nhật; chiều rộng ba hình chữ nhật khớp ba cạnh tam giác đáy |
| Cảnh 3D | Hai đáy song song; cạnh bên vuông góc đáy; nhãn không gọi đáy là tứ giác |

### Năm ví dụ đích

1. Đếm yếu tố và xác định hai đáy.
2. Tính `Sđ` của tam giác rồi tính thể tích.
3. Tính `Sxq` từ chu vi đáy và chiều cao lăng trụ.
4. Tính `Stp`/vật liệu của một lăng trụ kín.
5. Ứng dụng lều/mái/mô hình dạng lăng trụ, nêu rõ phần có/không có đáy.

### Lỗi phải loại bỏ

- Viết thiếu từ “tam giác” hoặc dùng copy của lăng trụ tứ giác.
- Dùng cùng ký hiệu `h` cho hai loại chiều cao mà không giải thích.
- Net có ba rectangle bằng nhau khi tam giác đáy không đều.
- Thiếu ví dụ, practice hoặc `Stp`.

## 7. Lăng trụ đứng tứ giác

**Nguồn:** `feedback/LĂNG TRỤ ĐỨNG TỨ GIÁC - BẢN MỚI TÔ VÀNG (1).docx`.

| Hạng mục | Nội dung đích |
|---|---|
| Yếu tố | 2 đáy là hai tứ giác bằng nhau và song song; 4 mặt bên hình chữ nhật; 8 đỉnh, 12 cạnh, 6 mặt |
| Ký hiệu | `Pđ`, `Sđ`, chiều cao lăng trụ `h` |
| Diện tích xung quanh | `Sxq = Pđ·h` |
| Diện tích toàn phần | `Stp = Sxq + 2Sđ` |
| Thể tích | `V = Sđ·h` |
| Net | 2 tứ giác bằng nhau + 4 hình chữ nhật; bề rộng bốn mặt bên khớp bốn cạnh đáy |
| Cảnh 3D | Cho thấy hai đáy tương ứng; không mặc định mọi lăng trụ tứ giác là hình hộp chữ nhật |

### Năm ví dụ đích

1. Nhận biết đáy/mặt bên/cạnh bên.
2. Tính `Pđ`, rồi tính `Sxq`.
3. Tính `Sđ`, rồi tính thể tích.
4. Tính `Stp`, chú ý hình dạng đáy cụ thể.
5. Ứng dụng vật thể có đáy tứ giác không nhất thiết là chữ nhật.

### Lỗi phải loại bỏ

- Thiếu từ “tứ giác” trong title/copy.
- Copy công thức/số mặt của lăng trụ tam giác.
- Net có bốn mặt bên không khớp cạnh đáy.
- Thiếu `Stp`, ví dụ hoặc luyện tập.

## 8. Hình chóp tam giác đều

**Nguồn:** `feedback/HÌNH CHÓP TAM GIÁC ĐỀU.docx`.

| Hạng mục | Nội dung đích |
|---|---|
| Ký hiệu | `S.ABC`; đáy `ABC` là tam giác đều; `O` là tâm đáy; `SO` là chiều cao; nếu `H` là trung điểm cạnh đáy thì `SH` là trung đoạn/đường cao mặt bên |
| Yếu tố | 4 đỉnh, 6 cạnh, 4 mặt; 3 mặt bên là các tam giác cân bằng nhau |
| Diện tích xung quanh | Với chóp đều: `Sxq = 1/2·Pđ·l`, trong đó `l` là trung đoạn/chiều cao mặt bên |
| Diện tích toàn phần | `Stp = Sxq + Sđ` |
| Thể tích | `V = 1/3·Sđ·h`, với `h = SO` |
| Net | 1 tam giác đều đáy + 3 tam giác cân bằng nhau; chỉ là 4 tam giác đều khi đề bài thật sự là tứ diện đều |
| Cảnh 3D | Phân biệt rõ `O`, `H`, `SO`, `SH`; cạnh khuất đúng khi xoay |

### Năm ví dụ đích

1. Xác định đáy, đỉnh, cạnh bên, mặt bên và chiều cao.
2. Tính diện tích đáy tam giác đều từ dữ kiện phù hợp.
3. Tính `Sxq` từ chu vi đáy và trung đoạn `l`.
4. Tính thể tích từ `Sđ` và `SO`.
5. Bài toán ứng dụng/mô hình mái chóp, phân biệt chiều cao đứng và chiều cao mặt bên.

### Blocker nội dung

- Không được khẳng định cả bốn mặt đều là tam giác đều trừ khi đang nói về tứ diện đều.
- Xóa câu copy từ hình hộp chữ nhật hoặc nội dung nói về các mặt chữ nhật.
- Nhãn `O/H`, `SO/SH` không được trùng vai trò hoặc đặt chồng nhau.
- Bổ sung `Stp`, ví dụ và luyện tập nếu đang thiếu.

## 9. Hình chóp tứ giác đều

**Nguồn:** `feedback/HÌNH CHÓP TỨ GIÁC ĐỀU.docx`.

| Hạng mục | Nội dung đích |
|---|---|
| Ký hiệu | `S.ABCD`; đáy `ABCD` là hình vuông; `O` là tâm đáy; `SO` là chiều cao |
| Yếu tố | 5 đỉnh, 8 cạnh, 5 mặt; các mặt bên `SAB`, `SBC`, `SCD`, `SDA` là bốn tam giác cân bằng nhau |
| Diện tích xung quanh | `Sxq = 1/2·Pđ·l` |
| Diện tích toàn phần | `Stp = Sxq + Sđ` |
| Thể tích | `V = 1/3·Sđ·h` |
| Net | 1 hình vuông + 4 tam giác cân bằng nhau, cạnh đáy mỗi tam giác khớp cạnh hình vuông |
| Cảnh 3D | Đủ bốn đỉnh đáy và bốn mặt bên; chiều cao đi tới tâm đáy |

### Năm ví dụ đích

1. Nhận biết và gọi đúng các mặt/cạnh.
2. Tính diện tích đáy/chu vi đáy vuông.
3. Tính `Sxq` từ cạnh đáy và `l`.
4. Tính thể tích từ cạnh đáy và chiều cao đứng.
5. Ứng dụng mái/chóp trang trí; phân biệt diện tích cần phủ với toàn phần hình học.

### Blocker phát hành

- Bất kỳ nội dung nào ghi `S.ABC` hoặc chỉ liệt kê ba mặt bên là sai đối tượng và phải chặn release.
- Không tái dùng model/net của chóp tam giác.
- Bổ sung `Stp`, ví dụ và luyện tập nếu thiếu.

## 10. Hình trụ

**Nguồn:** `feedback/HÌNH TRỤ.docx`.

| Hạng mục | Nội dung đích |
|---|---|
| Ký hiệu | Bán kính đáy `r`, chiều cao `h`; hai tâm đáy được ký hiệu rõ |
| Yếu tố | Hai đáy là hai hình tròn bằng nhau, song song; mặt xung quanh cong; trục nối hai tâm; đường sinh bằng chiều cao ở hình trụ đứng |
| Diện tích xung quanh | `Sxq = 2πrh` |
| Diện tích toàn phần | `Stp = 2πr(r+h)` |
| Thể tích | `V = πr²h` |
| Net | Một hình chữ nhật `2πr × h` và hai hình tròn bán kính `r` |
| Cảnh 3D | Cung sau của ellipse đáy dùng nét khuất phù hợp; không gọi là cạnh đa diện |

### Năm ví dụ đích

1. Nhận biết bán kính, đường kính, chiều cao và hai đáy.
2. Tính `Sxq`/nhãn lon không tính hai đáy.
3. Tính `Stp` cho vật kín.
4. Tính thể tích/sức chứa và đổi đơn vị.
5. Bài toán ngược tìm `h` hoặc `r` từ thể tích/dữ kiện khác.

### Lỗi phải loại bỏ

- Ký hiệu bán kính không nhất quán; nếu minh họa dùng `O'A` và `OB` thì cả hai phải biểu diễn đúng bán kính `r`.
- Net thiếu một đáy, sai chiều `2πr`, hoặc dùng chiều rộng không khớp chu vi.
- Hoạt động thủ công tạo hình trụ phải có đủ hai đáy nếu sản phẩm là hình trụ kín.

## 11. Hình nón

**Nguồn:** `feedback/HINH NON.docx`.

| Hạng mục | Nội dung đích |
|---|---|
| Ký hiệu | Bán kính đáy `r`, chiều cao đứng `h`, đường sinh `l` |
| Yếu tố | Một đáy tròn, một đỉnh, mặt xung quanh cong, trục/chiều cao vuông góc đáy |
| Diện tích xung quanh | `Sxq = πrl` |
| Diện tích toàn phần | `Stp = πr(l+r)` cho hình nón có đáy |
| Thể tích | `V = 1/3·πr²h` |
| Net | Một hình quạt bán kính `l`, cung dài `2πr`, cộng một hình tròn đáy nếu là nón kín |
| Cảnh 3D | Camera đủ gần; đường sinh và chiều cao là hai segment khác nhau; cung khuất đáy đúng |

### Năm ví dụ đích

1. Phân biệt `r`, `h`, `l` trên mô hình.
2. Tính `Sxq` từ `r,l`.
3. Tính `Stp` cho nón có đáy và phân biệt nón mở.
4. Tính thể tích từ `r,h`.
5. Ứng dụng phễu/mũ nón; xác định phần vật liệu thực sự cần dùng.

### Thực nghiệm bắt buộc

Minh họa ba lần đổ đầy một hình nón vào hình trụ có cùng diện tích đáy và cùng chiều cao để dẫn tới hệ số `1/3`. Text, mô hình và audio phải nêu rõ điều kiện “cùng đáy, cùng chiều cao”.

### Lỗi phải loại bỏ

- Lẫn `h` với `l` hoặc gọi đường sinh là cạnh huyền mà không có ngữ cảnh mặt cắt.
- Net mặt xung quanh thành hình chữ nhật.
- Không nói rõ mô hình/sản phẩm là nón mở hay nón có đáy khi tính `Stp`.

## 12. Hình cầu

**Nguồn:** `feedback/HINH CAU.docx`.

| Hạng mục | Nội dung đích |
|---|---|
| Ký hiệu | Tâm `O`, bán kính `R`, đường kính `2R` |
| Yếu tố | Mọi điểm trên mặt cầu cách `O` một khoảng `R`; mặt cắt qua tâm là đường tròn lớn |
| Diện tích mặt cầu | `S = 4πR²` |
| Thể tích khối cầu | `V = 4/3·πR³` |
| Net | Không có hình khai triển phẳng chính xác; thay bằng mặt cắt, lát cắt hoặc so sánh diện tích/thể tích có giải thích |
| Cảnh 3D | Camera đủ gần; đường tròn lớn/radius chỉ bật theo nhiệm vụ; label không nổi lộn xộn trên bề mặt |

### Năm ví dụ đích

1. Nhận biết tâm, bán kính và đường kính.
2. Tính diện tích mặt cầu.
3. Tính thể tích khối cầu.
4. Bài toán ngược tìm bán kính/đường kính.
5. Ứng dụng quả bóng/bể cầu gần đúng, có nêu giả định và làm tròn.

### Lỗi phải loại bỏ

- Dùng cụm “diện tích hình cầu”; dùng “diện tích mặt cầu”.
- Khẳng định có bốn đường tròn lớn đôi một vuông góc. Chỉ giới thiệu mặt cắt qua tâm theo nhiệm vụ cụ thể.
- Tạo net giả hoặc dùng hình phẳng khiến học sinh hiểu mặt cầu khai triển được chính xác.
- Mô hình quá nhỏ trong viewport.

## 13. Ma trận rollout và blocker

| Bài | Nội dung | 3D/net | Ví dụ/practice | Audio | Practical/privacy | Trạng thái ban đầu | Blocker nổi bật |
|---|---|---|---|---|---|---|---|
| Hình hộp chữ nhật | Chưa verify revision mới | Chưa verify | Chưa verify 5 ví dụ | Chưa verify `c` | Chưa tách đúng 5/6/7 | `not-started` | Gate 42/42 |
| Hình lập phương | Chưa verify | Clutter đường chéo | Chưa semantic review | Chưa verify | Cần bỏ chia sẻ công khai | `not-started` | Privacy + content order |
| Lăng trụ tam giác | Chưa verify | Net cần dimension parity | Chưa đủ evidence | Chưa verify | Chưa verify | `not-started` | Ký hiệu hai chiều cao |
| Lăng trụ tứ giác | Chưa verify | Không được thu hẹp thành cuboid | Chưa đủ evidence | Chưa verify | Chưa verify | `not-started` | Thiếu/nhầm “tứ giác” |
| Chóp tam giác đều | Có lỗi khái niệm tiềm ẩn | Nhãn O/H chồng | Chưa đủ evidence | Chưa verify | Chưa verify | `blocked` | Phân biệt chóp đều/tứ diện đều |
| Chóp tứ giác đều | Có lỗi ký hiệu đối tượng | Model/net phải làm riêng | Chưa đủ evidence | Chưa verify | Chưa verify | `blocked` | `S.ABC` sai; phải là `S.ABCD` |
| Hình trụ | Chưa verify ký hiệu | Net/radius cần sửa | Chưa semantic review | Chưa verify | Chưa verify | `not-started` | Parity chu vi-net |
| Hình nón | Chưa verify `h/l` | Camera nhỏ, net/arc | Chưa semantic review | Chưa verify | Chưa verify | `not-started` | Thực nghiệm hệ số `1/3` |
| Hình cầu | Có phát biểu cần sửa | Không được có net giả | Chưa semantic review | Chưa verify | Chưa verify | `blocked` | Thuật ngữ + đường tròn lớn |

`blocked` ở bảng trên là blocker nội dung đối với việc phát hành bài hiện tại; không có nghĩa là dừng toàn bộ công việc sửa bài.

## 14. Kiểm tra question bank theo từng hình

Số lượng 200 câu/hình chỉ là điều kiện cấu trúc. Mỗi hình phải có báo cáo riêng:

| Kiểm tra | Điều kiện pass |
|---|---|
| Coverage | Có đủ facts, formula, unit, net/scene interpretation, multistep và ứng dụng |
| Difficulty | Phân bố theo blueprint version; độ khó được review, không chỉ theo nhãn generator |
| Correctness | Stem, options, accepted answer, explanation và asset thống nhất |
| Provenance | Có source page/section hoặc authored record + reviewer |
| Duplicates | Không trùng nội dung thực chất trong cùng/khác mức khó |
| Distractors | Phản ánh lỗi hợp lý và chỉ có một đáp án đúng đối với choice |
| Grading | Answer kind/tolerance/unit khai báo rõ; corpus regression qua |
| Asset | File tồn tại, đúng hình, đúng số liệu, alt text và quyền sử dụng |
| Lifecycle | Draft/reviewed/published/archived đúng; archived không vào selection |

Mọi checkbox review cũ không có artifact tái lập phải được đưa về trạng thái cần review, không kế thừa tự động.

## 15. Quy trình duyệt một lesson revision

1. Content author cập nhật object canonical và source references.
2. Test schema/invariant kiểm tra công thức, ký hiệu, số ví dụ, asset và narration link.
3. Reviewer toán học kiểm tra facts/formulas/solutions/model parameters.
4. Reviewer sư phạm kiểm tra thứ tự hình thành kiến thức, wording, độ khó và feedback.
5. Reviewer media kiểm tra 3D/net/images/labels/hidden lines/alt/provenance.
6. Reviewer audio so transcript với text canonical và nghe playback.
7. QA chạy DOM/E2E, visual, 3D, a11y và data/privacy tests.
8. Hệ thống tạo revision hash từ text + formula + examples + assets + narration.
9. Chỉ revision hash đã đủ review mới được đánh dấu `verified`.
10. Bất kỳ thay đổi thành phần nào cũng tạo hash mới và vô hiệu approval cũ.

## 16. Definition of Done cho từng bài

- Đủ 7 mục đúng contract và deep link.
- Facts, notation, formulas và units đúng, không xung đột giữa text/audio/scene.
- Có 5 worked examples thực chất khác nhau, mỗi ví dụ có model/parameter riêng.
- Practice có grading typed và feedback phục hồi được.
- Net/3D đúng loại hình; camera, label và hidden-line policy đã qua visual review.
- Basic build không submit; real-product guide không nhúng submit; student-products private và chỉ nhận real-product.
- Content, pedagogy, media và audio approvals cùng một revision hash.
- Visual snapshots qua ở 375/768/1024/1440 và không tràn ngang ở 320.
- Keyboard, ARIA, contrast, reduced motion và DOM/WebGL fallback hoạt động.
- Production build, lesson E2E, API privacy tests và question sampling đều xanh.

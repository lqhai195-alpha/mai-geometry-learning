# Hệ thống UI/UX — Xưởng hình học biên tập

## Định hướng

Sản phẩm được tổ chức như một bàn thực hành: mô hình 3D là vật thể quan sát, còn nội dung bên cạnh là phiếu học tập. Giao diện ưu tiên sự bình tĩnh, rõ thứ bậc và đủ lớn cho học sinh lớp 7–9; không dùng phong cách dashboard SaaS dày đặc.

- Tên hướng thiết kế: **Xưởng hình học biên tập**.
- Điểm nhận diện: mô hình 3D + phiếu học tập + nhịp đánh số bảy chặng.
- DFII: **14/15** (impact 4, fit 5, feasibility 4, performance 4, consistency risk −3).
- Chữ: Be Vietnam Pro, một họ chữ duy nhất để tải nhanh và hiển thị tiếng Việt ổn định.
- Màu: nền giấy sáng, xanh phấn cho cấu trúc/điều hướng, cam hổ phách chỉ cho hành động hoặc cảnh báo.

## Token ngữ nghĩa

Các component phải ưu tiên token `--theme-*` thay cho mã màu trực tiếp:

- Surface: `--theme-canvas`, `--theme-canvas-strong`, `--theme-surface`.
- Text: `--theme-ink`, `--theme-muted`.
- Border: `--theme-border`.
- Brand/action: `--theme-accent`, `--theme-accent-strong`, `--theme-accent-soft`, `--theme-action`.
- State: `--theme-success-*`, `--theme-warning-*`, `--theme-danger-*`.
- Type: `--text-micro`, `--text-label`, `--text-meta`, `--text-control`, `--text-body`.

Tailwind v4 nhận các token cốt lõi qua `@theme inline`, nhưng CSS component hiện hữu tiếp tục dùng biến ngữ nghĩa để tránh một đợt viết lại rủi ro cao.

## Quy tắc trải nghiệm

- Mỗi bài học dùng đúng bảy chặng, không cuộn ngang trên desktop/tablet.
- Chặng “Tạo hình khối cơ bản” chỉ có vật liệu và hướng dẫn; không có vùng nộp bài.
- Chặng “Tạo sản phẩm thực tế” chứa quy trình làm và vùng nộp sản phẩm.
- Chặng “Sản phẩm sáng tạo” dùng để xem sản phẩm đã công bố và học hỏi ý tưởng.
- Màn khám phá giữ thứ tự điều khiển: Âm thanh → 3D → Xoay → Hiển thị.
- Nhãn kích thước không tự bật; cạnh khuất được biểu diễn bằng nét đứt khi bật lớp cạnh.
- Ví dụ minh họa và luyện tập là hai tab đồng cấp.

## Accessibility và responsive

- Tương phản chữ thường tối thiểu 4.5:1.
- Mục tiêu chạm tối thiểu 44 × 44 px; focus nhìn thấy rõ.
- Nội dung chính không nhỏ hơn 14 px; nhãn phụ không nhỏ hơn khoảng 12.5 px với base 18 px.
- Hỗ trợ `prefers-reduced-motion` và không phụ thuộc animation để hiểu trạng thái.
- Mốc kiểm thử bắt buộc: 375, 768, 1024 và 1440 px; không có cuộn ngang toàn trang.

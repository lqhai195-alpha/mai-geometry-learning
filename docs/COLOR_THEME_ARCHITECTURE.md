# Kien truc mau giao dien

## Muc tieu

He thong cung cap ba lua chon mau cho cac khu vuc san pham da dang nhap:

- `Xanh hoc thuat` (`blue`) la giao dien mac dinh.
- `Nang hien dai` (`sunny`) la giao dien sang, am va co do tuong phan tot cho lop hoc.
- `Reu hien dai` (`sage`) la giao dien trang - olive diu mat, phu hop cac phien hoc dai.

Trang gioi thieu cong khai tiep tuc dung giao dien xanh mac dinh. Lua chon mau khong thay doi noi dung bai hoc, du lieu hinh hoc hay y nghia cua cac mau trang thai.

## Bang mau da duyet

| Vai tro | Xanh hoc thuat | Nang hien dai | Reu hien dai |
| --- | --- | --- | --- |
| Canvas | `#F3F7FB` | `#FDFDFC` | `#FBFCF9` |
| Canvas dam | `#E8F0F8` | `#F7F5EF` | `#F0F3EA` |
| Surface | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` |
| Ink | `#10263D` | `#26231D` | `#20251E` |
| Muted | `#5D7185` | `#6B675E` | `#646B60` |
| Accent | `#155A92` | `#A06400` | `#526B3C` |
| Accent dam | `#0E4776` | `#7A4B00` | `#3B522A` |
| Accent nhat | `#DBEAF6` | `#FFF6D9` | `#E8F0DF` |
| CTA noi bat | `#155A92` | `#E4B341` | `#5F7946` |
| Chu tren CTA | `#FFFFFF` | `#26231D` | `#FFFFFF` |

Ty le thi giac cua `Nang hien dai` la khoang 88% trang/trung tinh, 8% vang rat nhat va 4% vang nhan. Mau vang khong duoc dung nhu mot lop phu nen toan trang; viewer 3D va cac surface lon uu tien mau trang.

`Reu hien dai` cung giu ty le khoang 88% trang/trung tinh, 8% sage rat nhat va 4% olive nhan. Olive duoc chon thay vi emerald/teal de khong trung voi mau success va hover hinh hoc.

## Hop dong token

Component chi duoc dung token theo vai tro, khong tu gan mau thuong hieu rieng:

```css
--theme-canvas;
--theme-canvas-strong;
--theme-surface;
--theme-surface-glass;
--theme-ink;
--theme-muted;
--theme-border;
--theme-accent;
--theme-accent-strong;
--theme-accent-soft;
--theme-accent-rgb;
--theme-accent-strong-rgb;
--theme-ambient-rgb;
--theme-accent-ink;
--theme-action;
--theme-action-ink;
--theme-action-hover;
--theme-action-hover-ink;
--theme-page-ambient-opacity;
--theme-shell-ambient-opacity;
--theme-shell-accent-opacity;
--theme-grid-opacity;
--theme-viewer-ambient-opacity;
--theme-control-active-background;
--theme-control-active-border;
--theme-control-active-ink;
--theme-control-active-shadow;
--theme-focus-ring;
--theme-shadow;
```

Nhom bien `--student-*` duoc giu nhu alias trong giai doan chuyen doi de cac man hinh cu khong bi vo. Code moi phai uu tien `--theme-*`.

## Cong thuc thi giac dung chung

Tat ca theme dung cung mot cau truc component va cung mot cong thuc trinh bay:

- Surface lon lay tu `--theme-canvas`, `--theme-surface` va `--theme-surface-glass`.
- Gradient nen chi thay cuong do qua cac token `*-ambient-opacity`; component khong re nhanh theo ten theme.
- CTA va control dang chon dung nhom `--theme-action-*` va `--theme-control-active-*`.
- Nen accent dam dung `--theme-accent-ink`; khong mac dinh chu tren moi mau deu la trang.
- Mau semantic cua thanh cong, canh bao, loi, hover hinh hoc va doi tuong dang chon khong phu thuoc theme.

Quy tac kiem tra: ngoai khoi khai bao token va swatch cua bo chon theme, CSS san pham khong duoc ghi truc tiep ma xanh thuong hieu. Doi palette phai thuc hien tai token/config, khong sua tung component.

## Bien kich hoat va luu tru

- `StudentShell` doc cookie `geometry-color-theme` o server va render dung theme ngay tu HTML dau tien, tranh chop mau khi hydrate.
- Parser kiem tra key truc tiep tren `COLOR_THEMES`; theme moi duoc khai bao trong config se tu dong tro thanh gia tri cookie hop le.
- `ColorThemeProvider` quan ly state tren client, cap nhat `data-color-theme` cho khu vuc san pham va phan tu `html`.
- Provider cap nhat cookie trong mot nam va `meta[name="theme-color"]` khi nguoi dung doi lua chon.
- Khi roi khu vuc san pham, metadata duoc dua ve mau xanh mac dinh de trang cong khai khong bi anh huong.
- Dong bo theme theo tai khoan/nhieu thiet bi la buoc mo rong sau; hien tai cookie giup khong can thay doi database hay API danh tinh.

## Vi tri dieu khien

`ColorThemeSelector` nam trong noi dung tai khoan da dang nhap. Ca popover desktop va bottom sheet mobile deu tai su dung `AuthRolePanel`, vi vay chi co mot diem tich hop va mot hanh vi thong nhat.

Moi lua chon co ten, mo ta, mau mau va dau chon. Danh sach duoc sinh tu key cua `COLOR_THEMES`, vi vay khong can sua component selector khi them theme. Mau sac khong phai dau hieu duy nhat.

## Ranh gioi voi Three.js

React context truyen mot goi `visuals` vao canvas va `Scene3D`, gom `viewerAccent`, `ambientStroke` va `ambientFill`. WebGL/canvas khong doc CSS variable truc tiep vi can gia tri mau cu the, nhung component cung khong tu re nhanh theo ten theme. Theme vang dung amber sang `#C99116`; theme reu dung olive sang `#6B854F`. Nen viewer va luoi nen doi theo theme, con cac mau mang y nghia hinh hoc van bat bien:

- Doi tuong dang chon: coral.
- Doi tuong hover: teal.
- Truc toa do: do, luc, lam.
- Thanh cong, canh bao va loi: giu mau semantic.

## Thuong hieu

Logo trong ung dung dung accent cua theme, trong khi nut teal van la chi tiet phu. Favicon va manifest tiep tuc dung mau xanh mac dinh de nhan dien on dinh ngoai ung dung.

## Kha nang tiep can

- Contrast toi thieu WCAG AA cho chu thuong.
- `Nang hien dai`: ink tren CTA `8.07:1`, accent tren surface `4.86:1`, muted tren surface `5.63:1`.
- `Reu hien dai`: chu trang tren CTA `4.87:1`, accent tren surface `5.95:1`, muted tren surface `5.51:1`.
- Moi dieu khien co focus ring theo theme va vung bam toi thieu 44px o mobile.
- Chuyen theme khong them animation nhap nhay; ton trong `prefers-reduced-motion`.

## Lo trinh chuyen doi

1. Khai bao token semantic va alias tuong thich nguoc.
2. Tich hop provider, cookie, metadata va bo chon theme.
3. Dua shell, dashboard, bai hoc, quan tri, popup tai khoan va mobile chrome ve token chung.
4. Dua accent cua viewer 3D qua React context.
5. Loai dan cac mau xanh hard-code khi cham vao tung component cu; khong thay mau semantic cua mien bai hoc.

## Ma tran QA

Kiem tra ca ba theme tai cac kich thuoc:

| Nhom | Kich thuoc tham chieu |
| --- | --- |
| Desktop | `1440 x 900` |
| Laptop/tablet ngang | `1024 x 768` |
| Tablet doc | `820 x 1180` |
| Mobile | `390 x 844` |

Luong bat buoc: dashboard, mo bai hoc, viewer 3D, luyen tap, quan tri, popover tai khoan desktop, bottom sheet tai khoan mobile, refresh trang sau khi doi theme.

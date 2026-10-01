"""Build reviewed editions of the teacher PDFs without changing the originals."""

from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

import pymupdf
from PIL import Image
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph


ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT.parent / "Kho đề"
OUTPUT = SOURCES / "Bản hiệu đính 2026-09-30"
FONT_DIR = Path("/System/Library/Fonts/Supplemental")
BODY_FONT = FONT_DIR / "Times New Roman.ttf"
pdfmetrics.registerFont(TTFont("Mai", str(BODY_FONT)))
pdfmetrics.registerFont(TTFont("MaiBold", str(FONT_DIR / "Times New Roman Bold.ttf")))
pdfmetrics.registerFontFamily("Mai", normal="Mai", bold="MaiBold")


def item(name, prompt, options, answer, reasoning, masks):
    return dict(name=name, prompt=prompt, options=options, answer=answer,
                reasoning=reasoning, masks=masks)


BOOKS = {
    "BAI TAP HH CHU NHAT.pdf": [
        item("Câu 13", "Hình hộp chữ nhật có thể tích 5,625 m³; chiều dài 2,5 m, chiều rộng bằng 3/5 chiều dài. Chiều cao là bao nhiêu?", "A. 2,5 m | B. 1 m | C. 1,75 m | D. 1,5 m", "D. 1,5 m", "Chiều rộng 1,5 m; chiều cao 5,625 : (2,5 × 1,5) = 1,5 m.", [(4, 261, 337)]),
        item("Câu 17", "Trong hình hộp chữ nhật ABCD.A′B′C′D′ có ba kích thước đôi một khác nhau, đẳng thức nào không đúng?", "A. AB = A′B′ | B. DC = D′C′ | C. AB = C′D′ | D. DC = DD′", "D", "DC là cạnh đáy, DD′ là cạnh bên; ba kích thước đôi một khác nhau.", [(4, 555, 606)]),
        item("Câu 20", "Hình hộp chữ nhật ABCD.A′B′C′D′ có CC′ = 4 cm, DC = 6 cm, CB = 3 cm. Kết luận nào không đúng?", "A. AD = 3 m | B. D′C′ = 6 cm | C. AA′ = 4 cm | D. A′B′ = 6 cm", "A", "AD = BC = 3 cm, không phải 3 m. Ba kết luận còn lại đúng.", [(5, 44, 273)]),
        item("Bài 5", "Hộp sữa dài 12,5 cm, rộng 10,5 cm, cao 22,5 cm; lượng sữa chiếm 80% thể tích. Hộp chứa khoảng bao nhiêu lít sữa khi làm tròn đến hàng đơn vị?", "A. 2 lít | B. 3 lít | C. 20 lít | D. 236 lít", "A. 2 lít", "V = 12,5 × 10,5 × 22,5 = 2 953,125 cm³. Sữa: 80% × V = 2 362,5 cm³ = 2,3625 lít ≈ 2 lít.", [(6, 538, 751)]),
    ],
    "BAI TAP HINH LAP PHUONG.pdf": [
        item("Câu 8", "Hộp nhôm không nắp hình lập phương cạnh 23 cm cần bao nhiêu mét vuông nhôm, bỏ qua mép nối?", "A. 2 645 m² | B. 26,45 m² | C. 0,2645 m² | D. 0,26 m²", "C. 0,2645 m²", "Diện tích năm mặt là 5 × 23² = 2 645 cm² = 0,2645 m². Phương án D chỉ là số làm tròn, đề không yêu cầu làm tròn.", [(2, 588, 678)]),
        item("Câu 18 (thay câu trùng)", "Một hình lập phương cạnh 8 cm có thể tích bằng bao nhiêu?", "A. 64 cm³ | B. 256 cm³ | C. 512 cm³ | D. 800 cm³", "C. 512 cm³", "V = 8³ = 512 cm³. Câu 17 trong bản gốc được giữ nguyên.", [(3, 730, 754), (4, 17, 42)]),
        item("Câu 19", "Công thức tính diện tích xung quanh hình lập phương cạnh a là gì?", "A. a³ | B. a² | C. 2a² | D. 4a²", "D. 4a²", "Có bốn mặt bên, mỗi mặt diện tích a².", [(4, 45, 98)]),
        item("Bài 3", "Hộp kín hình lập phương cạnh 3 cm. Tính riêng (a) thể tích hộp và (b) diện tích bìa làm sáu mặt, bỏ qua mép nối.", "(a) 27 cm³; (b) 54 cm²", "27 cm³ và 54 cm²", "V = 3³ = 27 cm³; S = 6 × 3² = 54 cm². Hai đại lượng không thể dùng chung một ô đơn vị.", [(4, 665, 736), (5, 17, 231)]),
    ],
    "BAI TAP LANG TRU DUNG TAM GIAC.pdf": [
        item("Câu 10", "Tính thể tích lăng trụ đứng tam giác trong hình gốc; các kích thước của hình được ghi bằng mét.", "A. 6 m² | B. 6 m³ | C. 9,6 m² | D. 9,6 m³", "D. 9,6 m³", "Thể tích bằng diện tích tam giác đáy nhân chiều dài lăng trụ; đơn vị phải là m³.", [(3, 390, 416)]),
        item("Bài 5b", "Hộp bìa đựng vừa khít lăng kính tam giác đều cạnh đáy 3 cm, dài 10 cm, hở cả hai đáy. Diện tích bìa cần dùng là bao nhiêu?", "A. 39 cm² | B. 90 cm² | C. 390 cm² | D. 900 cm²", "B. 90 cm²", "Chỉ tính ba mặt bên: (3 + 3 + 3) × 10 = 90 cm².", [(7, 521, 593), (8, 42, 178)]),
    ],
    "BAI TAP LANG TRU DUNG TU GIAC.pdf": [
        item("Câu 1", "Chọn phương án sai về lăng trụ đứng tứ giác.", "A. Hình hộp chữ nhật là một lăng trụ đứng tứ giác. | B. Hình chữ nhật là một lăng trụ đứng tứ giác. | C. Hình lập phương là một lăng trụ đứng tứ giác. | D. Lăng trụ đứng tam giác có hai đáy là tam giác.", "B", "Hình chữ nhật là hình phẳng, không phải khối lăng trụ. Các câu còn lại đúng.", [(1, 553, 687)]),
        item("Câu 16", "Cho S là diện tích đáy, h là chiều cao lăng trụ đứng tứ giác. Công thức thể tích nào đúng?", "A. V = Sh | B. V = 2Sh | C. V = Sh² | D. V = S + h", "A. V = Sh", "Thể tích của mọi lăng trụ đứng bằng diện tích đáy nhân chiều cao.", [(3, 604, 676)]),
        item("Bài 1", "Mương dài 20 m có tiết diện hình thang với hai đáy 1,8 m và 1,2 m, chiều sâu 1,5 m. Thể tích đất đào là bao nhiêu mét khối?", "A. 2,25 m³ | B. 45 m³ | C. 4,5 m³ | D. 450 m³", "B. 45 m³", "Diện tích tiết diện = (1,8 + 1,2) × 1,5 : 2 = 2,25 m²; thể tích = 2,25 × 20 = 45 m³.", [(4, 444, 568)]),
    ],
    "BAI TAP HINH CHOP TAM GIAC DEU.pdf": [
        item("Câu 16", "Tính chất nào luôn đúng với các cạnh bên của hình chóp tam giác đều?", "A. Bằng cạnh đáy | B. Đôi một khác nhau | C. Bằng nhau | D. Vuông góc với nhau", "C. Bằng nhau", "Ba cạnh bên của hình chóp tam giác đều bằng nhau.", [(4, 270, 349)]),
        item("Câu 17", "Định nghĩa nào mô tả đúng mọi hình chóp tam giác đều?", "A. Đáy là tam giác cân không đều, mặt bên là tam giác đều. | B. Đáy là tam giác đều, các mặt bên là những tam giác cân bằng nhau chung đỉnh. | C. Đáy là hình vuông, các mặt bên là tam giác cân. | D. Đáy là đa giác đều bất kỳ, các mặt bên là tam giác cân.", "B", "Phải nêu đúng đáy tam giác đều và các mặt bên tam giác cân bằng nhau có chung đỉnh.", [(4, 350, 484)]),
        item("Bài 1 - chuyển chủ đề", "Mái che giếng trời bốn mặt là chóp tứ giác đều. Bài này được chuyển sang phần bổ sung của tập HÌNH CHÓP TỨ GIÁC ĐỀU.", "", "Chuyển sang chóp tứ giác đều", "Bài yêu cầu diện tích bốn mặt bên của chóp tứ giác, không phải chóp tam giác.", [(5, 259, 663)]),
    ],
    "BAI TAP HINH CHOP TU GIAC DEU.pdf": [
        item("Câu 5", "Phóng to một hình chóp tứ giác đều theo tỉ số đồng dạng 2. Chu vi đáy thay đổi thế nào?", "A. Giảm 2 lần | B. Tăng 2 lần | C. Giảm 4 lần | D. Tăng 4 lần", "B. Tăng 2 lần", "Mọi độ dài tuyến tính, gồm cạnh đáy và chu vi đáy, đều tăng 2 lần.", [(2, 466, 563)]),
        item("Câu 15", "Hình chóp tứ giác đều có diện tích xung quanh 60 cm², chiều cao 4 cm và trung đoạn 5 cm. Thể tích là bao nhiêu?", "A. 36 cm³ | B. 48 cm³ | C. 60 cm³ | D. 72 cm³", "B. 48 cm³", "Từ Sxq = (P × 5)/2 = 60 suy ra P = 24, cạnh đáy 6 cm. Trung đoạn 5, nửa cạnh đáy 3 và chiều cao 4 tạo tam giác vuông 3-4-5. V = 6² × 4/3 = 48 cm³.", [(4, 71, 144)]),
        item("Bài bổ sung (chuyển từ tập chóp tam giác)", "Mái che giếng trời dạng chóp tứ giác đều có bốn mặt bên là tam giác đều cạnh 2 m. Lấy √3 ≈ 1,73. Tính diện tích kính của bốn mặt bên.", "A. 692 m² | B. 6,92 m² | C. 69,2 m² | D. 6920 m²", "B. 6,92 m²", "Mỗi mặt bên có diện tích (2² × √3)/4 ≈ 1,73 m²; bốn mặt là 6,92 m².", []),
    ],
    "BT HINH TRU.pdf": [
        item("Câu 13", "Hình trụ bán kính đáy 10 cm, chiều cao 9 cm có thể tích bao nhiêu?", "A. 90π cm³ | B. 300π cm³ | C. 900π cm³ | D. 1800π cm³", "C. 900π cm³", "V = πr²h = π × 10² × 9 = 900π cm³. Bản gốc hỏi nhầm hình nón và không có phương án chuẩn.", [(3, 231, 286)]),
        item("Bài 3", "Đèn trời dạng hình trụ đường kính 0,8 m, cao 1 m. Chỉ dán giấy lên mặt xung quanh, không tính hai đáy. Diện tích giấy là bao nhiêu?", "A. 0,9π m² | B. 0,8π m² | C. 10 m² | D. 8π m²", "B. 0,8π m²", "r = 0,4 m; Sxq = 2πrh = 2π × 0,4 × 1 = 0,8π m².", [(5, 474, 591)]),
        item("Bài 5", "Thùng rác hình trụ cao 0,8 m, đường kính 0,4 m. Lấy π ≈ 3,14. Thể tích gần đúng đến bốn chữ số thập phân theo m³ là bao nhiêu?", "A. 1,558 m³ | B. 0,1005 m³ | C. 0,1055 m³ | D. 0,1555 m³", "B. 0,1005 m³", "r = 0,2 m; V = 3,14 × 0,2² × 0,8 = 0,10048 m³ ≈ 0,1005 m³ = 100 480 cm³.", [(6, 276, 342)]),
    ],
    "BT HINH NON.pdf": [
        item("Câu 14", "Tam giác AOC vuông tại O, AO = 7 cm, OC = 5 cm. Quay tam giác quanh AO được hình nón. Đường sinh AC làm tròn đến hai chữ số thập phân là bao nhiêu?", "A. 8,60 cm | B. 8,06 cm | C. 8,62 cm | D. 8,50 cm", "A. 8,60 cm", "AC = √(AO² + OC²) = √74 ≈ 8,6023 cm.", [(3, 580, 697)]),
        item("Bài 1", "Đống muối hình nón cao 0,9 m, đường kính đáy 1,6 m. Thể tích khoảng bao nhiêu dm³, làm tròn đến hàng đơn vị?", "A. 602 dm³ | B. 603 dm³ | C. 604 dm³ | D. 605 dm³", "B. 603 dm³", "r = 8 dm, h = 9 dm; V = π × 8² × 9/3 = 192π ≈ 603,19 dm³.", [(4, 408, 498)]),
        item("Bài 5", "Mũ sinh nhật hình nón có đường kính đáy 22 cm, chiều cao 18 cm. Lấy π ≈ 3,14; bỏ qua mép nối. Diện tích bìa làm mặt xung quanh, làm tròn đến cm², bằng bao nhiêu?", "A. 726 cm² | B. 728 cm² | C. 729 cm² | D. 792 cm²", "C. 729 cm²", "r = 11 cm; l = √(18² + 11²) = √445 ≈ 21,095 cm. Sxq = 3,14 × 11 × √445 ≈ 728,62 cm² ≈ 729 cm².", [(6, 574, 663), (7, 224, 359)]),
    ],
    "BT HINH CAU.pdf": [
        item("Câu 3", "Mặt phẳng đi qua phần trong của hình cầu và không tiếp xúc với mặt cầu. Mặt cắt của hình cầu là hình gì?", "A. Hình vuông | B. Hình chữ nhật | C. Hình tam giác | D. Hình tròn", "D. Hình tròn", "Mặt phẳng thực sự cắt phần trong hình cầu tạo một hình tròn. Điều kiện này loại trường hợp tiếp xúc và không giao nhau.", [(2, 204, 301)]),
        item("Câu 18 (bổ sung số thiếu)", "Đường tròn lớn của hình cầu bán kính R có bán kính bằng bao nhiêu?", "A. R/2 | B. R | C. 2R | D. πR", "B. R", "Đường tròn lớn đi qua tâm hình cầu, nên bán kính bằng bán kính hình cầu.", [(4, 17, 45)]),
        item("Bài 4", "Quả bóng rổ hình cầu đường kính 24 cm. Thể tích làm tròn đến cm³ bằng bao nhiêu?", "A. 723 cm³ | B. 7 238 cm³ | C. 7 239 cm³ | D. 72 380 cm³", "B. 7 238 cm³", "r = 12 cm; V = 4πr³/3 = 2304π ≈ 7 238,23 cm³, làm tròn được 7 238 cm³.", [(6, 17, 282)]),
    ],
}

RECREATED_FIGURES = {
    "BAI TAP LANG TRU DUNG TAM GIAC.pdf": [
        ("Bài 3 - lều hình lăng trụ đứng tam giác", "triangular_prism/camp-tent-diagram-v2.webp"),
    ],
    "BT HINH TRU.pdf": [
        ("Bài 1a - thùng rác hình trụ", "cylinder/painted-trash-bin-v2.webp"),
    ],
    "BT HINH CAU.pdf": [
        ("Bài 1 - Xích đạo và Cực Bắc", "sphere/earth-globe-v2.webp"),
        ("Bài 5 - bồn trụ có hai đầu nửa cầu", "sphere/spherical-end-tank-v2.webp"),
    ],
}


TITLE_STYLE = ParagraphStyle("title", fontName="MaiBold", fontSize=16, leading=21, textColor=colors.HexColor("#123a55"))
HEAD_STYLE = ParagraphStyle("head", fontName="MaiBold", fontSize=11, leading=15, textColor=colors.HexColor("#123a55"))
BODY_STYLE = ParagraphStyle("body", fontName="Mai", fontSize=9.5, leading=14, alignment=TA_LEFT)
ANSWER_STYLE = ParagraphStyle("answer", fontName="MaiBold", fontSize=9.5, leading=14, textColor=colors.HexColor("#16635f"))


def paragraph(page, text, style, x, top, width):
    p = Paragraph(escape(text), style)
    _, height = p.wrap(width, 1000)
    p.drawOn(page, x, top - height)
    return top - height


def correction_pages(filename, entries):
    from reportlab.pdfgen import canvas

    packet = BytesIO()
    c = canvas.Canvas(packet, pagesize=(612, 792))
    y = 742
    paragraph(c, "BẢN HIỆU ĐÍNH BÀI TẬP", TITLE_STYLE, 42, y, 528)
    y -= 35
    y = paragraph(c, filename.replace(".pdf", ""), HEAD_STYLE, 42, y, 528) - 14
    y = paragraph(c, "Chỉ các câu được liệt kê dưới đây thay thế bản gốc. Các câu khác giữ nguyên. Phần ví dụ đầu tài liệu không nằm trong đợt rà soát.", BODY_STYLE, 42, y, 528) - 20
    page_no = 1
    for entry in entries:
        sections = [(entry["name"], HEAD_STYLE), ("Đề sửa: " + entry["prompt"], BODY_STYLE)]
        if entry["options"]:
            sections.append((entry["options"], BODY_STYLE))
        sections.extend([("Đáp án: " + entry["answer"], ANSWER_STYLE), ("Giải thích: " + entry["reasoning"], BODY_STYLE)])
        estimated = sum(Paragraph(escape(text), style).wrap(510, 1000)[1] for text, style in sections) + 48
        if y - estimated < 48:
            c.setFont("Mai", 8)
            c.drawRightString(570, 30, str(page_no))
            c.showPage()
            page_no += 1
            y = 742
        c.setFillColor(colors.HexColor("#f1f6f8"))
        c.roundRect(36, y - estimated + 12, 540, estimated, 9, stroke=0, fill=1)
        yy = y - 10
        for text, style in sections:
            yy = paragraph(c, text, style, 49, yy, 514) - 5
        y -= estimated + 12
    c.setFont("Mai", 8)
    c.drawRightString(570, 30, str(page_no))
    c.save()
    packet.seek(0)
    return pymupdf.open(stream=packet.getvalue(), filetype="pdf")


def add_recreated_figures(document, filename):
    figures = RECREATED_FIGURES.get(filename)
    if not figures:
        return
    page = document.new_page(width=612, height=792)
    page.insert_font(fontname="mai", fontfile=str(BODY_FONT))
    page.insert_text((42, 56), "HÌNH MINH HỌA VẼ LẠI", fontname="mai", fontsize=17, color=(0.07, 0.23, 0.33))
    page.insert_text((42, 78), "Số đo và cấu trúc hình giữ theo đề đã rà soát.", fontname="mai", fontsize=9, color=(0.2, 0.3, 0.35))
    for index, (caption, asset) in enumerate(figures):
        area = pymupdf.Rect(52, 100 + index * 322, 560, 374 + index * 322)
        path = ROOT / "public/question-bank/visual" / asset
        image_data = BytesIO()
        with Image.open(path) as image:
            image.save(image_data, format="PNG")
        page.insert_image(area, stream=image_data.getvalue(), keep_proportion=True)
        page.insert_text((54, area.y1 + 20), caption, fontname="mai", fontsize=11, color=(0.07, 0.23, 0.33))


def mark_replaced(source, entries):
    # Remove the erroneous block, including highlighted answer text, so a
    # printout of the reviewed edition cannot silently present it as valid.
    by_page = {}
    for entry in entries:
        for page_number, top, bottom in entry["masks"]:
            by_page.setdefault(page_number, []).append((top, bottom, entry["name"]))
    for number, spans in by_page.items():
        page = source[number - 1]
        for top, bottom, _ in spans:
            page.add_redact_annot(pymupdf.Rect(37, top, 574, bottom), fill=(1, 1, 1))
        page.apply_redactions()
        page.insert_font(fontname="mai", fontfile=str(BODY_FONT))
        for top, bottom, name in spans:
            note = f"{name}: dùng đề và đáp án đã sửa ở đầu tập."
            page.insert_text((45, min(top + 14, bottom - 2)), note,
                             fontname="mai", fontsize=8, color=(0.12, 0.35, 0.48))


def fix_title_and_typo(source, filename):
    if filename == "BT HINH TRU.pdf":
        page = source[0]
        page.add_redact_annot(pymupdf.Rect(37, 45, 574, 69), fill=(1, 1, 1))
        page.apply_redactions()
        page.insert_font(fontname="mai", fontfile=str(BODY_FONT))
        page.insert_text((45, 61), "HÌNH TRỤ", fontname="mai", fontsize=14, color=(0.12, 0.35, 0.48))
    if filename == "BT HINH NON.pdf":
        page = source[5]
        page.add_redact_annot(pymupdf.Rect(37, 76, 574, 102), fill=(1, 1, 1))
        page.apply_redactions()
        page.insert_font(fontname="mai", fontfile=str(BODY_FONT))
        page.insert_text((45, 92), "Làm tròn đến hàng phần mười: 1 492,3 cm².",
                         fontname="mai", fontsize=10, color=(0.12, 0.35, 0.48))


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for filename, entries in BOOKS.items():
        source = pymupdf.open(SOURCES / filename)
        mark_replaced(source, entries)
        fix_title_and_typo(source, filename)
        corrections = correction_pages(filename, entries)
        add_recreated_figures(corrections, filename)
        corrections.insert_pdf(source)
        path = OUTPUT / filename
        corrections.save(path, garbage=4, deflate=True)
        print(f"{path.name}: {len(entries)} corrections, {len(corrections)} pages")


if __name__ == "__main__":
    main()

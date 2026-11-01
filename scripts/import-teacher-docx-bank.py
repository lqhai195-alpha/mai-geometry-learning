#!/usr/bin/env python3
"""Extract the teacher's nine DOCX banks into a lossless review queue.

This deliberately does not publish questions: Word drawings and equations can
carry essential text that python-docx does not expose as ordinary paragraphs.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import unicodedata
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn


SOURCES = {
    "cube": "DẠNG HÌNH LẬP PHƯƠNG.docx",
    "rectangular_prism": "MẪU DẠNG HÌNH HỘP CHỮ NHẬT-1.docx",
    "triangular_prism": "DẠNG HÌNH LĂNG TRỤ ĐỨNG TAM GIÁC.docx",
    "quadrilateral_prism": "DẠNG HÌNH LĂNG TRỤ ĐỨNG TỨ GIÁC.docx",
    "triangular_pyramid": "MẪU DẠNG HÌNH CHÓP TAM GIÁC ĐỀU.docx",
    "square_pyramid": "MẪU DẠNG HÌNH CHÓP TỨ GIÁC ĐỀU.docx",
    "cylinder": "BAI_TAP_HINH_TRU.docx",
    "cone": "BAI_TAP_HINH_NON.docx",
    "sphere": "BAI_TAP_HINH_CAU.docx",
}

# These option fractions are WMF drawings in Word; each was read from the source image.
VERIFIED_WMF_OPTIONS = {
    "cone-015": (("73e250fcfc0f41ae9e59e5fb797536103ad8615916d5772f6226207b7797d07c",),
                 ("V = πR²h", "V = πRh", "V = (1)/(3)πR²h", "V = πRl")),
    "sphere-014": (("a47f36b18eca5a9bda3327eb7e42fbcea4ddb58d4c218249c1b0612105234b96", "73e250fcfc0f41ae9e59e5fb797536103ad8615916d5772f6226207b7797d07c"),
                   ("V = πR²h", "V = (4)/(3)πR³", "V = 4πR²", "V = (1)/(3)πR²h")),
    "sphere-038": (("25a8a6140da64e8cb211c42a908489377a275efa8765e191c40025f6148aafdb", "0e5ec2cd40be7358e093b559244f5c8d1898007133ea7acf55806b3a135d62a3"),
                   ("4π · 5²", "π · 5²", "(4)/(3)π · 5³", "(1)/(3)π · 5³")),
    "sphere-042": (("61fd3a3aa3998326a40659d9cdaf4b51d2686a319e517da9f020489f11c63b58", "d015e278d1ed45fc029b6c35ff262beffaefd3b57d20ffa0ddfd2a9de447c8d1", "bd58bc160061d94db665c4b795a4439d15f2f577ca486485a58f9185c2ed1557", "01a1cdfacd5087d60171698eb6d038c1de3e3ae11682bcc1568039a3f634ecd0"),
                   ("3/2", "9/4", "27/8", "8/27")),
    "sphere-044": (("836b791529148c1745750d59ba7df86427b02e43b596e0d87bd5b6cbcbcb6d49", "39f673d86fcc92dfc8285f0573a85eadc52f5644823a8c080d0979e7cfbfdf24", "cc5ea335b3c52091f0efa3d9b9deab8f6071f9f9b52c18f27d265245df13f332", "060cb28e8c777074c95e9d763ddd1506d19267226f5d6be49089195b9b7fb0ee"),
                   ("1/8", "1/2", "1/4", "1/16")),
}

VERIFIED_SOURCE_RECOVERIES = {
    "rectangular_prism-030": {
        "sourceSha256": "7271f1b8bf7522d6851aeb2ccbf64346d1b6965b4c3b37b5a09f099d311d5d5d",
        "promptStart": "Một bể bơi có chiều dài 12 m, chiều rộng 5 m và sâu 2,75 m.",
        "options": ("3070 viên", "3000 viên", "4500 viên", "1250 viên"),
        "answerLetter": "A",  # The Word solution ends with 3 070 tiles; no answer tag is present.
    },
}

QUESTION = re.compile(r"^Câu\s+(\d+)\s*[.(:\u00a0]", re.I)
ANSWER = re.compile(r"đ[aá]p\s*[aá]n(?:\s*đúng)?\s*[:.]?\s*([ABCD])(?=\b|Hướng)", re.I)
OPTION = re.compile(r"(?<![A-ZÀ-Ỹ])([ABCD])\s*[.)]\s*")
LEVEL = re.compile(r"mức\s*độ\s*(nhận\s*biết|thông\s*hiểu|vận\s*dụng)", re.I)
CATEGORY = re.compile(r"dạng\s+(?:về\s+)?([^)]*)", re.I)


def clean(value: str) -> str:
    value = unicodedata.normalize("NFC", value.replace("\u200b", " "))
    return re.sub(r"\s+", " ", value).strip(" .;:")


def category(value: str) -> str:
    value = clean(value).casefold()
    if "thể tích" in value or "thể tích" in value or "thể ti" in value:
        return "volume"
    if "diện tích" in value:
        return "surface_area"
    if "yếu tố" in value or "nhận biết" in value:
        return "elements"
    return "unclassified"


def inline_text(element) -> str:
    """Read Word text and OMML equations in document order."""
    tag = element.tag
    if tag in (qn("w:t"), qn("m:t")):
        return element.text or ""
    if tag in (qn("w:br"), qn("w:cr")):
        return "\n"
    if tag == qn("w:tab"):
        return "\t"
    if tag == qn("m:f"):
        num = element.find(qn("m:num"))
        den = element.find(qn("m:den"))
        if num is not None and den is not None:
            return f"({inline_text(num)})/({inline_text(den)})"
    if tag in (qn("m:sSup"), qn("m:sSub"), qn("m:sSubSup")):
        base = element.find(qn("m:e"))
        sub = element.find(qn("m:sub"))
        sup = element.find(qn("m:sup"))
        result = inline_text(base) if base is not None else ""
        if sub is not None:
            result += "_" + inline_text(sub)
        if sup is not None:
            superscript = inline_text(sup)
            result += superscript.translate(str.maketrans("0123456789+-=", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼")) if superscript.isdigit() else "^(" + superscript + ")"
        return result
    if tag == qn("m:d"):
        parts = [inline_text(child) for child in element if child.tag == qn("m:e")]
        return "(" + ", ".join(parts) + ")"
    return "".join(inline_text(child) for child in element)


def block_text(element, document) -> str:
    if element.tag == qn("w:p"):
        return unicodedata.normalize("NFC", inline_text(element)).strip()
    if element.tag == qn("w:tbl"):
        return unicodedata.normalize("NFC", "\n".join(inline_text(cell).strip() for cell in element.xpath('.//*[local-name()="tc"]'))).strip()
    if element.tag == qn("w:sdt"):
        content = element.find(qn("w:sdtContent"))
        if content is not None:
            return unicodedata.normalize("NFC", "\n".join(
                inline_text(paragraph).strip()
                for paragraph in content.xpath('.//*[local-name()="p"]')
            )).strip()
    return ""


def block_media(element, document) -> list[dict]:
    found = []
    for item in element.xpath('.//*[local-name()="blip" or local-name()="imagedata"]'):
        relation = item.get(qn("r:embed")) or item.get(qn("r:id"))
        if not relation or relation not in document.part.related_parts:
            continue
        part = document.part.related_parts[relation]
        found.append({
            "part": str(part.partname),
            "mimeType": part.content_type,
            "sha256": hashlib.sha256(part.blob).hexdigest(),
        })
    return found


def extract(source_dir: Path) -> dict:
    result = {"schemaVersion": 1, "sources": [], "questions": []}
    for shape, filename in SOURCES.items():
        path = source_dir / filename
        if not path.is_file():
            raise FileNotFoundError(path)
        doc = Document(path)
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        blocks = []
        for element in doc.element.body.iterchildren():
            text = block_text(element, doc)
            media = block_media(element, doc)
            if text or media:
                blocks.append((text, media))
        starts = [index for index, (text, _) in enumerate(blocks) if QUESTION.match(text)]
        result["sources"].append({"shapeKey": shape, "filename": filename, "sha256": digest, "questionCount": len(starts)})
        for ordinal, start in enumerate(starts, 1):
            end = starts[ordinal] if ordinal < len(starts) else len(blocks)
            header = blocks[start][0]
            chunk = blocks[start:end]
            answer_at = next((i for i, (text, _) in enumerate(chunk) if ANSWER.search(text)), None)
            before_answer = chunk[:answer_at] if answer_at is not None else chunk
            if answer_at is not None:
                answer_block = chunk[answer_at][0]
                answer_in_block = ANSWER.search(answer_block)
                if answer_in_block and answer_in_block.start():
                    before_answer = [*before_answer, (answer_block[:answer_in_block.start()], [])]
            before_text = "\n".join(text for text, _ in before_answer)
            before_text = unicodedata.normalize("NFC", before_text)
            before_text = re.sub(r"(là)(?=A[.)])", r"\1 ", before_text, flags=re.I)
            if all(re.search(rf"\b{letter}\)", before_text) for letter in "abcd") and not re.search(r"\bA[.)]", before_text):
                before_text = re.sub(r"\b([abcd])\)", lambda match: match.group(1).upper() + ")", before_text)
            option_matches = []
            expected_option = "A"
            for match in OPTION.finditer(before_text):
                if match.group(1) == expected_option:
                    option_matches.append(match)
                    if expected_option == "D":
                        break
                    expected_option = chr(ord(expected_option) + 1)
            options = {}
            for index, match in enumerate(option_matches):
                next_start = option_matches[index + 1].start() if index + 1 < len(option_matches) else len(before_text)
                options[match.group(1).upper()] = clean(before_text[match.end():next_start])
            header_lines = header.splitlines()
            fallback_prompt_raw = None
            option_lines = [text for text, _ in before_answer if text]
            if len(options) < 4 and len(option_lines) >= 5 and re.match(r"^D\s*[.)]", option_lines[-1]) and all(
                "\n" not in line and len(line) < 100 for line in option_lines[-4:]
            ):
                options = {
                    letter: clean(re.sub(r"^[ABCD]\s*[.)]\s*", "", line))
                    for letter, line in zip("ABCD", option_lines[-4:])
                }
                fallback_prompt_raw = "\n".join(option_lines[:-4])
            if not options and before_answer and before_answer[-1][0].count("\n") >= 4:
                lines = [line.strip() for line in before_text.splitlines() if line.strip()]
                if len(lines) >= 6 and all(len(line) < 100 for line in lines[-4:]):
                    options = {
                        letter: clean(re.sub(r"^[ABCD]\s*[.)]\s*", "", line))
                        for letter, line in zip("ABCD", lines[-4:])
                    }
                    fallback_prompt_raw = "\n".join(lines[:-4])
            if not options and len(before_answer) >= 2:
                last = before_answer[-1][0].strip()
                matches = list(re.finditer(r"\b([BCD])\s*[.)]\s*", last))
                if [match.group(1) for match in matches] == list("BCD") and matches[0].start() > 0:
                    options = {"A": clean(last[:matches[0].start()])}
                    for index, match in enumerate(matches):
                        end = matches[index + 1].start() if index < 2 else len(last)
                        options[match.group(1)] = clean(last[match.end():end])
                    fallback_prompt_raw = "\n".join(text for text, _ in before_answer[:-1])
            if not options and len(before_answer) >= 2:
                last = before_answer[-1][0]
                values = re.findall(r"\d[\d\s,\.\u2009]*?\s*cm3(?=\d|\s|D\.|$)", last)
                if len(values) == 4 and "D." in last:
                    options = dict(zip("ABCD", map(clean, values)))
                    fallback_prompt_raw = "\n".join(text for text, _ in before_answer[:-1])
            if not options:
                for repeated in (r"Đỉnh\s+[A-Z]", r"Hình chóp có\s+\d+\s+mặt"):
                    matches = list(re.finditer(repeated, before_text))
                    if len(matches) == 4:
                        options = {
                            letter: clean(before_text[match.start():matches[index + 1].start() if index < 3 else len(before_text)])
                            for index, (letter, match) in enumerate(zip("ABCD", matches))
                        }
                        fallback_prompt_raw = before_text[:matches[0].start()]
                        break
            prompt_raw = fallback_prompt_raw if fallback_prompt_raw is not None else (before_text[:option_matches[0].start()] if option_matches else before_text)
            classification_line = header_lines[0]
            if prompt_raw.startswith(classification_line):
                prompt_raw = prompt_raw[len(classification_line):]
            prompt = clean(prompt_raw)
            level_match = LEVEL.search(header)
            category_match = CATEGORY.search(header)
            level = clean(level_match.group(1)).casefold() if level_match else None
            category_raw = clean(category_match.group(1)) if category_match else None
            section = next((text for text, _ in reversed(blocks[:start]) if re.match(r"^DẠNG\s+\d+\s*[.]", text, re.I)), None)
            category_code = category(category_raw or "")
            if category_code == "unclassified" and section:
                category_code = category(section)
            answer_match = ANSWER.search(chunk[answer_at][0]) if answer_at is not None else None
            answer_letter = answer_match.group(1).upper() if answer_match else None
            explanation_parts = [text for text, _ in chunk[answer_at + 1:]] if answer_at is not None else []
            if answer_match:
                explanation_parts.insert(0, chunk[answer_at][0][answer_match.end():])
            explanation = clean("\n".join(explanation_parts))
            media = list({item["sha256"]: item for _, items in chunk for item in items}.values())
            verified = VERIFIED_WMF_OPTIONS.get(f"{shape}-{ordinal:03d}")
            if verified:
                expected_media, reviewed_options = verified
                if not set(expected_media).issubset({item["sha256"] for item in media}):
                    raise ValueError(f"Reviewed WMF options no longer match {shape}-{ordinal:03d}")
                options = dict(zip("ABCD", reviewed_options))
            recovery = VERIFIED_SOURCE_RECOVERIES.get(f"{shape}-{ordinal:03d}")
            if recovery:
                if digest != recovery["sourceSha256"] or not prompt.startswith(recovery["promptStart"]):
                    raise ValueError(f"Reviewed source recovery no longer matches {shape}-{ordinal:03d}")
                option_lines = [clean(text) for text, _ in chunk if clean(text)]
                expected = list(recovery["options"])
                if not all(any(line == value or line == "D. " + value for line in option_lines) for value in expected):
                    raise ValueError(f"Reviewed options no longer match {shape}-{ordinal:03d}")
                solution = " ".join(option_lines)
                if "3 070 (viên)" not in solution:
                    raise ValueError(f"Reviewed solution no longer matches {shape}-{ordinal:03d}")
                options = dict(zip("ABCD", expected))
                answer_letter = recovery["answerLetter"]
                prompt = prompt.split(expected[0])[0].strip()
                explanation_start = solution.find("Hướng dẫn giải")
                if explanation_start < 0:
                    raise ValueError(f"Reviewed explanation no longer matches {shape}-{ordinal:03d}")
                explanation = clean(solution[explanation_start:])
            issues = []
            if media:
                issues.append("source_media_requires_imagegen_and_visual_review")
            if set(options) != set("ABCD"):
                issues.append("options_incomplete_or_unreadable")
            if any(not value for value in options.values()):
                issues.append("empty_or_unreadable_option")
            if len(set(options.values())) != len(options):
                issues.append("duplicate_option_text")
            if not answer_letter or answer_letter not in options:
                issues.append("answer_missing_or_unreadable")
            if not prompt or len(prompt) < 8:
                issues.append("prompt_incomplete_or_unreadable")
            if not level or category_code == "unclassified":
                issues.append("taxonomy_needs_review")
            result["questions"].append({
                "id": f"teacher-20261028-{shape}-{ordinal:03d}",
                "shapeKey": shape,
                "sourceFile": filename,
                "sourceSha256": digest,
                "sourceOrdinal": ordinal,
                "sourceItemNo": QUESTION.match(header).group(1),
                "classificationLine": classification_line,
                "level": level,
                "categoryRaw": category_raw,
                "categorySection": section,
                "categoryCode": category_code,
                "prompt": prompt,
                "options": options,
                "answerLetter": answer_letter,
                "explanationRaw": explanation,
                "sourceMedia": media,
                "reviewIssues": issues,
                "status": "needs_review",
            })
    return result


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-dir", type=Path, default=Path.home() / "Downloads")
    parser.add_argument("--out", type=Path, default=Path("data/teacher-docx-bank-2026-10-28.json"))
    args = parser.parse_args()
    data = extract(args.source_dir)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Extracted {len(data['questions'])} questions from {len(data['sources'])} sources into {args.out}")
    print(f"Visual review required: {sum(bool(q['sourceMedia']) for q in data['questions'])}")
    print(f"Text/taxonomy review required: {sum(any(i != 'source_media_requires_imagegen_and_visual_review' for i in q['reviewIssues']) for q in data['questions'])}")


if __name__ == "__main__":
    main()

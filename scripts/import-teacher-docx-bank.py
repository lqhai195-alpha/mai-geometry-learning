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
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn
from docx.table import Table
from docx.text.paragraph import Paragraph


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

QUESTION = re.compile(r"^Câu\s+(\d+)\s*[.(:\u00a0]", re.I)
ANSWER = re.compile(r"đ[aá]p\s*[aá]n\s*[:.]?\s*([ABCD])\b", re.I)
OPTION = re.compile(r"(?<![A-Za-zÀ-ỹ])([ABCD])\s*[.)]\s*", re.I)
LEVEL = re.compile(r"mức\s*độ\s*(nhận\s*biết|thông\s*hiểu|vận\s*dụng)", re.I)
CATEGORY = re.compile(r"dạng\s+(?:về\s+)?([^)]*)", re.I)


def clean(value: str) -> str:
    return re.sub(r"\s+", " ", value.replace("\u200b", " ")).strip(" .;:")


def category(value: str) -> str:
    value = clean(value).casefold()
    if "thể tích" in value or "thể tích" in value or "thể ti" in value:
        return "volume"
    if "diện tích" in value:
        return "surface_area"
    if "yếu tố" in value or "nhận biết" in value:
        return "elements"
    return "unclassified"


def block_text(element, document) -> str:
    if element.tag == qn("w:p"):
        return Paragraph(element, document).text.strip()
    if element.tag == qn("w:tbl"):
        table = Table(element, document)
        return "\n".join(cell.text for row in table.rows for cell in row.cells).strip()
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
            before_text = "\n".join(text for text, _ in before_answer)
            option_matches = list(OPTION.finditer(before_text))
            options = {}
            for index, match in enumerate(option_matches):
                next_start = option_matches[index + 1].start() if index + 1 < len(option_matches) else len(before_text)
                options[match.group(1).upper()] = clean(before_text[match.end():next_start])
            header_lines = header.splitlines()
            prompt_raw = before_text[:option_matches[0].start()] if option_matches else before_text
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
            explanation = clean("\n".join(text for text, _ in chunk[answer_at + 1:])) if answer_at is not None else ""
            media = list({item["sha256"]: item for _, items in chunk for item in items}.values())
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

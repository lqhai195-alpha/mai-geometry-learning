#!/usr/bin/env python3
"""Extract the owner's 35 corrected Word questions without changing the original bank."""

from __future__ import annotations

import hashlib
import importlib.util
import json
import re
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path('/Users/haile/Downloads/35 câu đã kiểm tra lại.docx')
OUTPUT = ROOT / 'data/teacher-docx-reviewed-2026-11-01.json'
spec = importlib.util.spec_from_file_location('teacher_docx_import', ROOT / 'scripts/import-teacher-docx-bank.py')
assert spec and spec.loader
bank_import = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bank_import)


def media_in_block(block, document):
    media = []
    for image in block.xpath('.//*[local-name()="blip" or local-name()="imagedata"]'):
        relation_id = image.get(qn('r:embed')) or image.get(qn('r:id'))
        if relation_id not in document.part.related_parts:
            continue
        part = document.part.related_parts[relation_id]
        media.append({
            'part': str(part.partname),
            'sha256': hashlib.sha256(part.blob).hexdigest(),
            'mimeType': part.content_type,
        })
    return media


def extract():
    document = Document(SOURCE)
    original = json.loads((ROOT / 'data/teacher-docx-bank-2026-10-28.json').read_text())
    original_by_id = {question['id']: question for question in original['questions']}
    pending = (ROOT / 'docs/TEACHER_DOCX_PENDING_2026-11-01.md').read_text()
    expected = set(re.findall(r'^\| `([^`]+)` \|', pending, re.MULTILINE))
    chunks = {}
    code = None
    for block in document.element.body.iterchildren():
        text = bank_import.block_text(block, document).strip()
        marker = re.match(r'^Mã đối chiếu ([a-z_]+-\d{3})\s+\|', text)
        if marker:
            code = marker.group(1)
            if code not in expected or code in chunks:
                raise ValueError(f'Unexpected or duplicate question marker: {code}')
            chunks[code] = []
            continue
        if code and not text.startswith('GHI CHÚ CẦN SỬA:') and (text or media_in_block(block, document)):
            chunks[code].append((text, media_in_block(block, document)))
    if set(chunks) != expected or len(chunks) != 35:
        raise ValueError('The reviewed Word document must contain exactly the 35 pending question IDs')

    questions = []
    for short_id, blocks in chunks.items():
        question_id = f'teacher-20261028-{short_id}'
        previous = original_by_id[question_id]
        first = blocks[0][0]
        if not bank_import.QUESTION.match(first):
            raise ValueError(f'Question header missing: {short_id}')
        answer_index = next((index for index, (text, _) in enumerate(blocks) if bank_import.ANSWER.search(text)), None)
        if answer_index is None:
            raise ValueError(f'Answer missing: {short_id}')
        before = blocks[1:answer_index]
        answer = bank_import.ANSWER.search(blocks[answer_index][0]).group(1).upper()
        explanation_parts = [text for text, _ in blocks[answer_index + 1:]]
        while explanation_parts and re.fullmatch(r'Hình\s+(?:lập phương|hộp chữ nhật|cầu|nón|chóp tam giác đều|chóp tứ giác đều)', explanation_parts[-1], re.I):
            explanation_parts.pop()
        explanation = bank_import.clean('\n'.join(explanation_parts))
        media = list({item['sha256']: item for _, items in blocks for item in items}.values())
        questions.append({
            'id': question_id,
            'shapeKey': previous['shapeKey'],
            'sourceFile': SOURCE.name,
            'sourceSha256': hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
            'sourceItemNo': previous['sourceItemNo'],
            'classificationLine': first,
            'level': previous['level'],
            'categoryCode': previous['categoryCode'],
            'answerLetter': answer,
            'contentBlocks': [text for text, _ in before if text],
            'explanationRaw': explanation,
            'sourceMedia': media,
        })
    return {'schemaVersion': 1, 'sourceFile': SOURCE.name, 'sourceSha256': questions[0]['sourceSha256'], 'questions': questions}


if __name__ == '__main__':
    result = extract()
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(f'Extracted {len(result["questions"])} reviewed questions to {OUTPUT}')

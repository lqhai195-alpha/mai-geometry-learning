# Phan loai 169 cau kho he thong cu

Ngay 03/11/2026, Turso production co 638 cau `published`, `is_ai_generated = 0`: 469 cau `teacher_docx` da co nhan Loai/Dang tu dong phan loai trong 9 file Word, va 169 cau cu chua co hai nhan nay. Trong 169 cau cu, 126 cau co `source_kind = existing_curated_bank` va 43 cau co `source_kind = teacher_source_visual`.

Bang doi chieu tung cau nam tai `data/legacy-question-taxonomy-2026-11-03.json`, khoa bang `canonical_key` de giu dung nhan khi ma `id` trong production khac ma tao boi seed. Nhan cua 169 cau nay duoc suy ra tu noi dung theo cung quy uoc Loai/Dang cua bo de Word; chung khong co dong phan loai mau do trong chinh 9 file Word.

- `Nhan biet / Yeu to co ban`: cau nhan dien, cau tao va cac yeu to hinh hoc.
- `Thong hieu / Dien tich` hoac `The tich`: cong thuc, giai thich cong thuc va tinh truc tiep.
- `Van dung / Dien tich` hoac `The tich`: bai toan thuc te, so sanh va suy luan.

Hai cau ngoai nhom dien tich/the tich duoc doi chieu rieng: `cone.question.088` tinh duong sinh va `sphere.question.182` suy ra duong kinh tu chu vi, deu thuoc `Yeu to co ban`. `cylinder.question.185` hoi dong thoi dien tich xung quanh va the tich, nen nhan Dang la `Tong hop dien tich xung quanh va the tich`.

`questionToSeedRow` ghi nhan nay vao `answer_spec`; `scripts/backfill-legacy-question-taxonomy.ts --apply` chi cap nhat `answer_spec` cua dung 169 cau dang phat hanh sau khi sao luu gia tri cu tai `.local-data`. Bo loc kho de lay ca nhan Word va nhan 169 cau cu, con tab `De Word` chi thong ke 469 cau Word.

Luu y van hanh: `.env.local` hien tro den SQLite cuc bo (`TURSO_URL=file:...`), khong phai Turso production. Script in ro dich dang dung; khi cap nhat remote phai co ca `--apply --production` va `TURSO_URL` remote. Khong ket luan production da duoc cap nhat tu ket qua chay script voi `.env.local`. Sau khi cap nhat, doi chieu truc tiep `mai-geometry-production` va mo kho de bang phien giao vien tren web.

Ngay 03/11/2026 da sua 169 cau cu tren dung `mai-geometry-production` sau khi sao luu database vao `.local-data/release-2026-11-03/mai-geometry-production-before-legacy-taxonomy.db` (`integrity_check = ok`). Kiem tra production: 126/126 `existing_curated_bank`, 43/43 `teacher_source_visual`, 469/469 `teacher_docx` co Loai; nhom Word lay Dang tu manifest file goc trong API. Trang kho de trong phien giao vien da hien Loai/Dang cho cac cau trong anh bao loi.

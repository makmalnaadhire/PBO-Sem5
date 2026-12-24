# PRD-13 — Kelola Master Audit

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-13 |
| Fitur | Kelola Master Audit (Zona, Indikator, Bobot) |
| Aktor utama | Super Admin; Auditor sebagai pembaca |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | ADM-08–ADM-10 |
| BPMN terkait | `GW_AdminMenu`, `Flow_Ad5`, `Task_A3_Check`, `Flow_Ad9`, `Task_A3_DB`, `Flow_Ad13`, `GW_AdminLanjut`; dipakai di `Task_AudStep12` dan `Task_AudStep34` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Mengelola kerangka penilaian audit: zona, indikator, bobot, dan versi template checklist. Master ini menjadi acuan auditor saat mengisi Tahap 1–4 dan acuan server saat menghitung skor, tanpa mengubah hasil audit yang sudah dipublikasikan.

## 2. Aktor, Akses, dan Dependensi

- **Admin:** membuat, mengubah, dan mempublikasikan versi master checklist/zona/indikator/bobot.
- **Auditor Lead/Monitor:** hanya membaca master yang berlaku untuk auditnya; tidak dapat mengubah.
- **Dependensi:** form audit di [PRD-09](PRD-09-pelaksanaan-audit-dan-monitoring.md); perhitungan skor/snapshot di [PRD-10](PRD-10-skor-dan-publikasi.md).

## 3. Alur dan Aturan Bisnis

1. Admin membuka menu **Kelola Zona, Indikator & Bobot** (`GW_AdminMenu` → `Flow_Ad5`).
2. Admin dapat menambah/mengubah zona, indikator di dalam zona (termasuk penanda boolean **syarat kritis**, default `false`), dan bobot indikator. Penanda syarat kritis disimpan pada `indicators.is_critical`; saat versi template disusun nilainya dibekukan per versi pada `weights.indicator_critical` seperti nama indikator. Versi template lama yang belum memiliki kolom ini dianggap tidak memiliki syarat kritis.
3. Setiap perubahan master yang siap dipakai diterbitkan sebagai **versi template** baru (`checklist_template_versions`). Menerbitkan versi baru tidak mengubah baris `weights` versi lama.
4. Audit yang sudah dimulai tetap terikat pada versi template saat audit dimulai; perubahan master tidak mengubah form atau hasil audit yang sedang berjalan. Audit baru memakai versi aktif yang terbaru.
5. Validasi: bobot berupa angka valid (tidak negatif); tahap 1–4; penanda syarat kritis boolean; aturan jumlah bobot/skala mengikuti OQ-01 (skala 0–100, skor akhir dibatasi 49 bila indikator kritis < 30). Perubahan yang membuat master tidak valid ditolak. Seed idempoten membuat 4 zona dan 9 indikator sesuai OQ-01 lalu menerbitkan versi aktif baru tanpa membuat duplikat.
6. Publikasi skor menyimpan snapshot beserta versi template/bobot. Perubahan master setelah publikasi tidak mengubah snapshot terbit (lihat [PRD-10](PRD-10-skor-dan-publikasi.md)).
7. Semua perubahan master dan penerbitan versi dicatat di audit log; admin kembali ke `GW_AdminLanjut`.

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| ADM-08 | Admin dapat mengelola zona dan indikator (tambah, ubah, nonaktifkan, serta mengatur penanda syarat kritis) dengan validasi input. | Must |
| ADM-09 | Admin dapat mengelola bobot serta menerbitkan versi template checklist dengan penanda syarat kritis yang dibekukan per versi; audit berjalan memakai versi saat dimulai, audit baru memakai versi aktif. | Must |
| ADM-10 | Perubahan master tidak mengubah snapshot skor yang sudah `published`; auditor hanya memiliki akses baca ke master. | Must |

## 5. Data Terkait

`zones`, `indicators` (`is_critical`), `weights` (`indicator_critical`), `checklist_template_versions`, `audit_checklist_entries`/`audit_stage_results` (terikat versi template), `score_snapshots`, `audit_logs`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-MST-01 | Admin dapat menambah zona/indikator/bobot valid dan mengatur syarat kritis; master baru tampil pada form audit untuk audit baru dengan versi template terbaru dan penanda kritis beku di versi tersebut. |
| AC-MST-02 | Auditor tidak dapat mengubah master melalui UI maupun API (403); form audit menampilkan master read-only. |
| AC-MST-03 | Mengubah bobot setelah audit berjalan tidak mengubah form/hasil audit tersebut; audit baru memakai versi terbaru. |
| AC-MST-04 | Mengubah master setelah skor `published` tidak mengubah nilai snapshot maupun skor publik yang sudah ada. Input bobot tidak valid ditolak server. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: bobot berbeda per institusi, approval berjenjang untuk perubahan master, preview dampak skor historis.
- Dependensi: PRD-09, PRD-10.
- OQ terkait: OQ-01 (sudah diputuskan; rincian tahap, indikator, bobot, skala, rumus, dan syarat kritis di [README](README.md)).

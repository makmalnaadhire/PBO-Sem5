# PRD-10 — Skor & Publikasi

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-10 |
| Fitur | Skor & Publikasi |
| Aktor utama | Sistem; dipicu Lead/Monitor; dibaca publik; master dikelola Admin |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | SCR-01–SCR-03 |
| BPMN terkait | `Task_AudSkor` (Hitung Skor & Publikasi), `GW_AudScoreMerge`, `GW_AudNeedMonitor`, `GW_MonitorSetuju` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Menghitung skor aksesibilitas institusi dari hasil audit yang sudah selesai dan mempublikasikannya sebagai snapshot yang stabil. Publikasi hanya boleh terjadi setelah semua syarat monitoring terpenuhi dan lead atau monitor mengonfirmasi penerbitan.

## 2. Aktor, Akses, dan Dependensi

- **Sistem:** menghitung skor di server, menyimpan snapshot, mempublikasikan.
- **Lead Auditor:** menyelesaikan semua tahap berindikator lalu mengonfirmasi penerbitan untuk audit tanpa monitor.
- **Monitor:** persetujuan dan konfirmasi penerbitan menjadi gate untuk audit dengan `monitor_required = true`.
- **Admin:** mengelola master zona/indikator/bobot ([PRD-13](PRD-13-kelola-master-audit.md)); tidak mengedit snapshot terbit.
- **Publik:** membaca skor institusi melalui [PRD-02](PRD-02-direktori-dan-skor-publik.md).
- **Dependensi:** hasil audit dari [PRD-09](PRD-09-pelaksanaan-audit-dan-monitoring.md); output dapat diekspor lewat [PRD-11](PRD-11-ekspor-laporan-resmi.md).

## 3. Alur dan Aturan Bisnis

1. **Pemicu publikasi:**
   - Audit tanpa monitor wajib: setelah lead menyelesaikan semua tahap berindikator dan mengonfirmasi penerbitan → `GW_AudNeedMonitor` “Tidak” → `Task_AudSkor`. Menyimpan tahap saja tidak menerbitkan skor.
   - Audit dengan monitor wajib: hanya setelah monitor memilih “Setuju”, mengonfirmasi penerbitan, → `GW_AudScoreMerge` → `Task_AudSkor`. Tombol Batal tidak mengubah status atau data.
2. **Perhitungan:** server memeriksa kelengkapan data audit yang dipersyaratkan, mengambil bobot dan penanda syarat kritis yang dibekukan pada versi template audit, lalu menghitung skor hitungan (rata-rata berbobot, skala 0–100) dan rincian per zona/indikator. Jika ada indikator syarat kritis bernilai di bawah 30, skor akhir = nilai terkecil antara skor hitungan dan 49; jika tidak, skor akhir = skor hitungan. Klien tidak boleh mengirim skor final; skor sementara pada tugas audit memakai fungsi server yang sama.
3. **Snapshot:** saat publikasi, sistem menyimpan `score_snapshots` berisi `institution_id`, `audit_id`, `computed_score` (skor hitungan), `total_score` (skor akhir), `critical_indicator_ids` (indikator penyebab pembatasan), rincian per zona/indikator, versi template/bobot, dan waktu publikasi. Snapshot bersifat immutable; snapshot lama tanpa kolom baru tidak diubah dan dianggap tidak memiliki syarat kritis.
4. **Gate:** jika `monitor_required = true` dan belum ada persetujuan monitor, publikasi ditolak dan status tetap `pending_monitor`.
5. **Perubahan master:** admin dapat mengubah bobot untuk audit berikutnya; snapshot yang sudah `published` tidak berubah. Koreksi skor terbit memerlukan audit/publikasi baru (di luar MVP).
6. **Publikasi:** status laporan/audit menjadi `published`; skor snapshot terbaru (skor akhir) tampil di direktori, pita, kategori, dan detail institusi. Jika skor dibatasi, alasan seperti `Skor hitungan 80, dibatasi menjadi 49 karena Ramp atau akses tanpa tangga bernilai 0.` ditampilkan di tugas audit, dialog penerbitan, detail institusi, PDF, dan CSV. Kejadian publikasi dicatat di audit log.
7. **Ekspor:** setelah `published`, alur auditor dapat melanjutkan ke ekspor laporan resmi ([PRD-11](PRD-11-ekspor-laporan-resmi.md)); ekspor memuat skor hitungan, skor akhir, dan alasan pembatasan bila ada.

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| SCR-01 | Server menghitung skor hitungan dan skor akhir dari hasil audit, bobot, serta syarat kritis yang berlaku pada versi template; tidak menerima skor final dari klien. | Must |
| SCR-02 | Publikasi hanya diizinkan bila `monitor_required = false` atau monitor sudah menyetujui; jika belum, publikasi ditolak dan status tetap `pending_monitor`. | Must |
| SCR-03 | Menyimpan snapshot skor immutable (skor hitungan, skor akhir, indikator kritis penyebab, rincian zona/indikator, versi bobot, waktu) dan menyajikan skor akhir snapshot terbaru sebagai skor publik; perubahan master tidak mengubah snapshot terbit. | Must |

## 5. Data Terkait

`audits`, `audit_stage_results`, `audit_checklist_entries`, `zones`, `indicators` (`is_critical`), `weights` (`indicator_critical`), `checklist_template_versions`, `score_snapshots` (`computed_score`, `total_score`, `critical_indicator_ids`), `score_snapshot_items`, `reports.status`, `audit_logs`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-SCR-01 | Audit tanpa monitor wajib yang menyelesaikan semua tahap berindikator belum menerbitkan skor; setelah lead mengonfirmasi tombol Terbitkan, server membuat snapshot `published` dan skor tampil di halaman publik institusi. |
| AC-SCR-02 | Audit dengan monitor wajib tidak menghasilkan skor publik sebelum monitor menyetujui dan mengonfirmasi penerbitan; setelah konfirmasi, snapshot diterbitkan sekali dan tercatat di audit log. |
| AC-SCR-03 | Setelah skor terbit, mengubah bobot master oleh admin tidak mengubah nilai snapshot maupun skor publik yang sudah ada. |
| AC-SCR-04 | Indikator syarat kritis < 30 membatasi skor akhir maksimal 49 tanpa menaikkan skor hitungan yang sudah ≤ 49; snapshot menyimpan skor hitungan, skor akhir, dan indikator penyebabnya; alasan pembatasan tampil di tugas audit, dialog penerbitan, detail institusi, PDF, dan CSV. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: koreksi/unpublish skor terbit, perhitungan ulang massal, perbandingan/benchmark institusi.
- Dependensi: PRD-02, PRD-09, PRD-11, PRD-13.
- OQ terkait: OQ-01 (sudah diputuskan: tahap, indikator, bobot, skala 0–100, rata-rata berbobot, dan batas syarat kritis 49), OQ-03 (laporan terbit), OQ-05 (ekspor).

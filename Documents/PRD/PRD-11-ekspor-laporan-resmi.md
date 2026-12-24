# PRD-11 — Ekspor Laporan Resmi

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-11 |
| Fitur | Ekspor Laporan Resmi |
| Aktor utama | Lead/Monitor yang ditugaskan, Super Admin |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | EXP-01–EXP-02 |
| BPMN terkait | `Task_AudSkor`, `Flow_Au15`, `Task_AudEkspor`, `Flow_Au16`, `GW_AudLanjut` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Menyediakan laporan resmi yang dapat diunduh dalam format PDF dan CSV setelah audit/skor dipublikasikan. Ekspor menjadi bukti ringkas hasil audit yang dapat dibagikan, tanpa membocorkan identitas pelapor atau data mentah di luar penugasan.

## 2. Aktor, Akses, dan Dependensi

- **Lead/Monitor yang ditugaskan:** dapat mengekspor laporan resmi untuk audit `published` yang menjadi penugasannya.
- **Admin:** dapat mengekspor laporan resmi untuk audit `published` (pengawasan).
- **Pengguna lain/guest:** tidak dapat mengekspor laporan resmi; hanya dapat mengakses tautan publik bila disediakan.
- **Dependensi:** snapshot skor dari [PRD-10](PRD-10-skor-dan-publikasi.md); status audit/laporan dari [PRD-09](PRD-09-pelaksanaan-audit-dan-monitoring.md) dan README §4.2.

## 3. Alur dan Aturan Bisnis

1. Setelah `Task_AudSkor` berhasil dan status laporan/audit `published`, alur auditor menawarkan `Task_AudEkspor` (PDF/CSV).
2. Pengguna berwenang memilih format → server memeriksa status `published` dan otorisasi (admin atau auditor dengan penugasan pada audit tersebut).
3. Server menghasilkan file dari snapshot skor `published`: identitas institusi, tanggal audit, lead auditor, monitor (jika ada), skor total (skor akhir), skor hitungan, rincian skor per zona, ringkasan temuan, dan tanggal publikasi. Jika snapshot dibatasi oleh syarat kritis, PDF dan CSV memuat alasan pembatasan (skor hitungan, skor akhir, dan indikator kritis penyebabnya); CSV memuat kolom `skor_hitungan` dan `alasan_pembatasan`.
4. File tidak memuat identitas/email pelapor; foto bukti mentah dan data audit di luar penugasan tidak disertakan secara default.
5. Ekspor dapat diulang selama audit masih `published` dan selalu mengambil snapshot terbaru yang berlaku; file tidak memengaruhi status audit.
6. Setiap ekspor dicatat di audit log (aktor, waktu, format, audit/laporan terkait).
7. Jika laporan belum `published`, permintaan ekspor ditolak; jika pengguna tidak berwenang, ditolak dengan 403. Kegagalan pembuatan file tidak boleh mengubah data audit.

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| EXP-01 | Menghasilkan laporan resmi PDF dan CSV dari snapshot skor `published` dengan isi minimum yang ditetapkan, termasuk skor hitungan dan alasan pembatasan bila skor dibatasi syarat kritis. | Must |
| EXP-02 | Membatasi ekspor hanya untuk audit `published` dan aktor berwenang; log setiap ekspor; tidak menyertakan identitas pelapor atau data mentah di luar penugasan. | Must |

## 5. Data Terkait

`score_snapshots` (`total_score`, `computed_score`, `critical_indicator_ids`), `score_snapshot_items`, `audits`, `institutions`, `zones`, `indicators`, `audit_stage_results`/ringkasan temuan, `export_logs`/`audit_logs`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-EXP-01 | Permintaan ekspor untuk audit yang belum `published` ditolak tanpa menghasilkan file. |
| AC-EXP-02 | Lead/monitor yang ditugaskan atau admin dapat mengunduh PDF dan CSV untuk audit `published`; akun lain mendapat 403. |
| AC-EXP-03 | File PDF/CSV memuat skor dan institusi terkait, tidak memuat email/nama pelapor, dan setiap ekspor tercatat di audit log; ekspor dapat diulang selama `published`. Bila skor dibatasi syarat kritis, alasan pembatasan tampil di PDF dan kolom `alasan_pembatasan` di CSV. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: tanda tangan digital, watermark personal, ekspor batch semua institusi, format selain PDF/CSV.
- Dependensi: PRD-09, PRD-10.
- OQ terkait: OQ-05 (sifat wajib/opsional ekspor), OQ-03 (data yang boleh tampil).

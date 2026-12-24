# PRD-09 — Pelaksanaan Audit & Monitoring

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-09 |
| Fitur | Pelaksanaan Audit & Monitoring |
| Aktor utama | Institutional Auditor (Lead dan Monitor) |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | AUD-01–AUD-04, MON-01–MON-02 |
| BPMN terkait | `GW_AudQueueMerge`, `Task_AudAntrean`, `Task_AudTinjau`, `GW_AudValid`, `Task_AudTolak`, `Task_AudTolakDB`, `Task_AudStep12`, `Task_AudStep34`, `GW_AudNeedMonitor`, `Task_MonitorTinjau`, `GW_MonitorSetuju`, `GW_AudScoreMerge`, `GW_AudLanjut` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Menjalankan pekerjaan auditor setelah penugasan: meninjau bukti laporan, menolak laporan tidak valid, melaksanakan audit Tahap 1–4, serta menjalankan monitoring eksternal read-only dan gate persetujuan sebelum skor dipublikasikan.

## 2. Aktor, Akses, dan Dependensi

- **Lead Auditor:** hanya untuk laporan yang ditugaskan sebagai lead; dapat meninjau bukti, mengisi Tahap 1–4, merevisi hasil, dan mengonfirmasi penerbitan skor pada audit tanpa monitor.
- **Monitor:** hanya untuk audit yang ditugaskan sebagai monitor; akses read-only ke bukti, progres, checklist, temuan lead, serta dapat menambah catatan dan memutuskan setuju/tolak. Persetujuan monitor juga memerlukan konfirmasi penerbitan. Tidak dapat mengubah temuan lead.
- **Admin:** tidak mengedit temuan audit; dapat melihat untuk tata kelola.
- **Dependensi:** penugasan dari [PRD-08](PRD-08-penugasan-audit.md); master checklist/zona/indikator/bobot read-only dari [PRD-13](PRD-13-kelola-master-audit.md); perhitungan/publikasi skor di [PRD-10](PRD-10-skor-dan-publikasi.md).

## 3. Alur dan Aturan Bisnis

1. Auditor login dan lolos validasi status + penugasan ([PRD-01](PRD-01-autentikasi-dan-akun.md)). `Task_AudAntrean` hanya menampilkan tugas yang ditugaskan kepada auditor tersebut, diurutkan prioritas/upvote lalu waktu penugasan.
2. **Tinjau bukti:** lead membuka laporan `assigned` → status `in_review`.
   - Tidak valid → isi alasan penolakan wajib → status `rejected`; alur selesai.
   - Valid → status `in_audit`.
3. **Audit Tahap 1–4:** lead mengisi Tahap 1–2 (Eksterior & Pintu Masuk) lalu Tahap 3–4 (Sirkulasi & Fasilitas). Definisi indikator, bobot, syarat kritis, dan rumus tahap mengikuti OQ-01 ([README](README.md)). Setiap tahap menampilkan panduan nilai sekali di atas daftar indikator: `0 = tidak ada atau tidak bisa dipakai`, `30 = ada, tetapi butuh bantuan orang lain`, `60 = bisa dipakai mandiri, tetapi ada ukuran yang tidak memenuhi standar`, `100 = semua yang diperiksa memenuhi standar`. Isian tetap bebas 0–100 dan auditor diminta menulis hasil ukur di Temuan. Master checklist bersifat read-only; jawaban disimpan per tahap.
4. **Akses monitor:** jika monitor ditugaskan, ia melihat audit yang sama secara read-only sejak penugasan dan dapat menambah catatan monitoring di sepanjang Tahap 1–4.
5. **Setelah Tahap 4 selesai:** Skor sementara di tugas audit dihitung server dengan aturan yang sama seperti publikasi: rata-rata berbobot, lalu dibatasi menjadi `min(skor hitungan, 49)` bila ada indikator syarat kritis bernilai di bawah 30. Jika dibatasi, alasannya ditampilkan di tugas audit dan dialog penerbitan.
   - `monitor_required = false` → lead meninjau ringkasan nilai lalu menekan **Terbitkan** dan mengonfirmasi penerbitan. Menyimpan tahap tidak pernah langsung menerbitkan skor. Setelah konfirmasi, alur lanjut ke perhitungan dan publikasi skor ([PRD-10](PRD-10-skor-dan-publikasi.md)); status menjadi `published`.
   - `monitor_required = true` → status `pending_monitor`; monitor menilai hasil.
6. **Gate monitor:** `GW_MonitorSetuju`
   - Setuju → monitor mengonfirmasi penerbitan skor, lalu alur lanjut ke perhitungan/publikasi skor (PRD-10); status `published`. Tombol Batal pada konfirmasi tidak mengubah apa pun.
   - Tidak → status `revision_required`; alur kembali ke Tahap 1–2. Lead memperbaiki dan mengirim ulang Tahap 1–4 → status kembali `pending_monitor` sampai monitor menyetujui. Alasan dan waktu permintaan revisi ditampilkan kepada lead dan monitor yang ditugaskan, tetapi disaring dari API pelapor dan publik.
7. Semua perpindahan status, penyimpanan tahap, catatan monitor, dan keputusan monitor dicatat di audit log. Eskalasi penolakan berulang belum ada di MVP (OQ-04).
8. Batas akses: identitas pelapor disamarkan; data di luar penugasan dan kredensial auditor lain tidak terlihat; bukti tidak dapat diunduh massal.

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| AUD-01 | Daftar tugas hanya berisi penugasan aktif milik auditor (lead/monitor), terurut prioritas/upvote lalu waktu penugasan. | Must |
| AUD-02 | Lead dapat meninjau bukti laporan yang ditugaskan dan memilih valid atau menolak dengan alasan wajib. | Must |
| AUD-03 | Lead dapat mengisi, menyimpan, dan mengirim audit Tahap 1–4 untuk laporan valid, dengan panduan nilai 0/30/60/100 di tiap tahap dan skor sementara server yang menerapkan syarat kritis. | Must |
| AUD-04 | Lead dapat memperbaiki dan mengirim ulang hasil audit setelah monitor menolak (`revision_required`). | Must |
| MON-01 | Monitor dapat mengakses audit yang ditugaskan secara read-only, melihat progres/bukti/checklist/temuan, dan menambah catatan monitoring tanpa mengubah temuan lead. | Must |
| MON-02 | Monitor dapat menyetujui atau menolak hasil audit; persetujuan memerlukan konfirmasi penerbitan, dan keputusan menjadi gate sebelum perhitungan/publikasi skor. | Must |

## 5. Data Terkait

`audits` (`lead_auditor_id`, `monitor_auditor_id`, `monitor_required`, `template_version_id`, `monitor_approved_at`, `revision_count`), `audit_stage_results`, `audit_checklist_entries`, `monitor_notes`, `weights` (`indicator_critical` beku per versi), `score_snapshots` (`computed_score`, `total_score`, `critical_indicator_ids`), `report_media` (akses terbatas), `reports.status` sebagai status alur kanonik, `report_status_history`, `audit_logs`. Nilai status mengikuti README §4.2.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-AUD-01 | Auditor hanya melihat tugas yang ditugaskan; membuka laporan di luar penugasan mengembalikan 403/404. |
| AC-AUD-02 | Penolakan laporan tanpa alasan ditolak server; penolakan valid mengubah status menjadi `rejected` dan laporan hilang dari daftar tugas aktif. |
| AC-AUD-03 | Menyelesaikan semua tahap berindikator pada audit tanpa kewajiban monitor tidak langsung menerbitkan skor; lead harus meninjau ringkasan nilai lalu mengonfirmasi tombol Terbitkan sebelum perhitungan/publikasi. Pada audit dengan monitor wajib, status menjadi `pending_monitor` dan belum ada skor publik; persetujuan monitor juga memerlukan konfirmasi. Skor sementara dan dialog penerbitan memakai aturan syarat kritis yang sama dan menampilkan alasan bila skor dibatasi. |
| AC-AUD-04 | Monitor menekan “Tidak” → status `revision_required`; lead dapat mengirim ulang hasil revisi → status kembali `pending_monitor`. |
| AC-AUD-05 | Monitor dapat melihat audit dan menambah catatan, tetapi request mengubah temuan lead ditolak server. |
| AC-AUD-06 | Respons lead/monitor tidak memuat identitas pelapor atau data laporan lain di luar penugasan. |
| AC-AUD-07 | Setiap tahap yang memiliki indikator menampilkan panduan nilai 0/30/60/100 tepat sekali di atas daftar indikator; isian tetap menerima angka 0–100. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: draft/resume lintas sesi (OQ-07), eskalasi penolakan monitor berulang (OQ-04), penggantian auditor di tengah audit, tanda tangan digital.
- Dependensi: PRD-01, PRD-07, PRD-08, PRD-10, PRD-13.
- OQ terkait: OQ-01 (sudah diputuskan), OQ-04, OQ-07.

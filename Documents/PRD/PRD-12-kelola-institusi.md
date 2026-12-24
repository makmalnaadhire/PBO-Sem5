# PRD-12 — Kelola Institusi

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-12 |
| Fitur | Kelola Institusi |
| Aktor utama | Super Admin |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | ADM-06–ADM-07 |
| BPMN terkait | `GW_AdminMenu`, `Flow_Ad4`, `Task_A2_Inst`, `Flow_Ad8`, `Task_A2_DB`, `Flow_Ad12`, `GW_AdminLanjut` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Menyediakan master institusi dan fasilitas publik di Kota Balikpapan yang menjadi dasar direktori publik, laporan komunitas, audit, dan skor. Admin dapat menambah, memperbarui, serta menonaktifkan institusi tanpa merusak data historis yang sudah mereferensikannya.

## 2. Aktor, Akses, dan Dependensi

- **Admin:** satu-satunya aktor yang dapat membuat, mengubah, dan menonaktifkan institusi.
- **Publik/Guest:** hanya dapat membaca institusi aktif melalui [PRD-02](PRD-02-direktori-dan-skor-publik.md).
- **Dependensi:** laporan ([PRD-03](PRD-03-lapor-kendala.md)), auditor/verifikasi ([PRD-01](PRD-01-autentikasi-dan-akun.md), [PRD-07](PRD-07-verifikasi-auditor.md)), penugasan ([PRD-08](PRD-08-penugasan-audit.md)), skor ([PRD-10](PRD-10-skor-dan-publikasi.md)).

## 3. Alur dan Aturan Bisnis

1. Admin membuka menu **Kelola Master Institusi** (`GW_AdminMenu` → `Flow_Ad4`).
2. Admin dapat melihat daftar institusi, membuat baru, atau mengubah data.
3. Field institusi: nama, slug unik, alamat/lokasi, kota yang dikunci ke Kota Balikpapan, deskripsi singkat, status aktif. Slug dibentuk dari nama dan divalidasi unik.
4. Validasi server-side: field wajib, slug unik, kota hanya `Balikpapan` (nilai lain ditolak), tidak ada duplikasi nama yang tidak disengaja (peringatan bila perlu).
5. Institusi aktif tampil di direktori publik dan dapat dipilih sebagai institusi laporan baru.
6. Institusi **dinonaktifkan** (bukan hard delete) bila sudah direferensikan laporan, audit, skor, atau bookmark: hilang dari direktori publik, tidak dapat menerima laporan baru, tetapi data historis tetap utuh. Hard delete hanya boleh jika belum ada referensi.
7. Perubahan disimpan atomik (`Task_A2_DB`) dan dicatat di audit log; admin kembali ke `GW_AdminLanjut`.

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| ADM-06 | Admin dapat membuat dan memperbarui master institusi (nama, slug unik, alamat/lokasi, deskripsi, status aktif) dengan kota terkunci ke Kota Balikpapan dan validasi server-side. | Must |
| ADM-07 | Admin dapat menonaktifkan/arsip institusi yang direferensikan tanpa menghapus relasi historis; institusi nonaktif tidak tampil di direktori publik dan tidak dapat dipilih untuk laporan baru. | Must |

## 5. Data Terkait

`institutions` (`id`, `name`, `slug`, `address`, `city`, `description`, `is_active`, audit fields), `reports`, `audits`, `score_snapshots`, `bookmarks`, `auditor_profiles.home_institution_id`, `audit_logs`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-INST-01 | Institusi baru yang valid langsung tampil di direktori publik dan dapat dipilih pada form laporan. |
| AC-INST-02 | Slug duplikat, field wajib kosong, atau kota selain Balikpapan ditolak server-side dan tidak menyimpan perubahan parsial. |
| AC-INST-03 | Institusi yang dinonaktifkan hilang dari direktori publik dan form laporan baru, tetapi laporan/audit/skor historisnya tetap dapat diakses sesuai hak akses; aksi non-admin mendapat 403. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: import massal institusi, verifikasi alamat eksternal, gambar/logo institusi, penggabungan duplikat institusi.
- Dependensi: PRD-02, PRD-03, PRD-07, PRD-08, PRD-10.

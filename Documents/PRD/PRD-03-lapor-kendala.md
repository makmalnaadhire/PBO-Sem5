# PRD-03 — Lapor Kendala

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-03 |
| Fitur | Lapor Kendala |
| Aktor utama | Pengguna Terdaftar |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | REP-01–REP-03 |
| BPMN terkait | `GW_UserFitur`, `Flow_U7`, `Task_U1_Lapor`, `Flow_U11`, `Task_U1_Simpan`, `Flow_U15`, `GW_UserLanjut` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Memungkinkan pengguna terdaftar melaporkan kendala aksesibilitas fisik pada suatu institusi dengan deskripsi, lokasi, dan bukti foto. Laporan masuk ke antrean komunitas dengan status awal `submitted`, dapat di-upvote, lalu ditugaskan admin ke auditor.

## 2. Aktor, Akses, dan Dependensi

- **Pengguna Terdaftar:** satu-satunya aktor yang dapat membuat laporan komunitas; wajib login.
- **Guest:** diarahkan ke auth gate ([PRD-01](PRD-01-autentikasi-dan-akun.md)) lalu kembali ke form lapor.
- **Institusi:** harus ada dan aktif di master institusi ([PRD-12](PRD-12-kelola-institusi.md)).
- **Dependensi hilir:** upvote ([PRD-04](PRD-04-upvote-laporan.md)), pemantauan ([PRD-06](PRD-06-pantau-status-laporan.md)), penugasan admin ([PRD-08](PRD-08-penugasan-audit.md)), persiapan data untuk [PRD-09](PRD-09-pelaksanaan-audit-dan-monitoring.md).

## 3. Alur dan Aturan Bisnis

1. Pengguna masuk dari `GW_UserFitur` → Lapor; guest melalui auth gate.
2. Pengguna memilih institusi aktif, mengisi deskripsi kendala dan lokasi, lalu mengunggah foto.
3. Validasi server-side: institusi valid/aktif, deskripsi/lokasi wajib, minimal 1 foto.
4. Foto divalidasi (default: JPEG/PNG/WebP; maks 5 foto; maks 5 MB per foto), nama file disanitasi, disimpan di storage dengan akses terbatas.
5. Sistem menyimpan laporan + media secara atomik; status awal `submitted`; pelapor = pengguna saat ini.
6. Ringkasan laporan (deskripsi, lokasi umum, jumlah upvote, status) tampil di feed publik tanpa identitas pelapor dan tanpa foto bukti mentah.
7. Pelapor dapat melihat detail laporan dan fotonya sendiri melalui PRD-06. Bukti mentah dapat diakses lead/monitor yang ditugaskan dan admin.
8. Bila validasi/upload gagal: tidak ada data parsial; tampilkan pesan kesalahan per field. Rate limit pembuatan laporan aktif.
9. Di MVP, laporan tidak dapat diedit/dihapus oleh pengguna; laporan bermasalah ditangani moderasi admin ([PRD-14](PRD-14-moderasi-laporan.md)).

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| REP-01 | Form lapor: pilih institusi aktif, isi deskripsi dan lokasi, validasi server-side. | Must |
| REP-02 | Upload minimal 1 foto; validasi MIME/ekstensi/ukuran/jumlah, sanitasi nama file, simpan akses terbatas, dan simpan laporan+media secara atomik. | Must |
| REP-03 | Laporan baru berstatus `submitted`; ringkasan tampil di feed publik tanpa identitas pelapor/bukti mentah; pelapor dapat melihat detail miliknya. | Must |

## 5. Data Terkait

`reports` (`institution_id`, `reporter_id`, deskripsi, lokasi, status `submitted`, `upvote_count`), `report_media`, `report_status_history`, `institutions`, `audit_logs`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-REP-01 | Guest yang membuka form lapor diarahkan ke auth gate; setelah login kembali ke form dan dapat mengirim laporan. |
| AC-REP-02 | Pengguna terdaftar mengirim laporan valid → tersimpan status `submitted` dan muncul di ringkasan publik tanpa nama/email pelapor. |
| AC-REP-03 | Laporan tanpa foto, file dengan tipe/ukuran salah, atau melebihi jumlah maksimum ditolak server tanpa menyimpan data parsial. |
| AC-REP-04 | Foto bukti mentah tidak dapat diakses guest/pengguna lain; hanya pelapor, auditor yang ditugaskan, dan admin yang dapat mengaksesnya. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: edit/hapus laporan oleh pengguna, kategori kendala taksonomis, peta/GPS interaktif, komentar publik.
- OQ terkait: OQ-03 (self-upvote dan visibilitas bukti), batas upload dapat dikonfigurasi di environment.

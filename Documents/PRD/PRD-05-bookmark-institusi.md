# PRD-05 — Bookmark Institusi

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-05 |
| Fitur | Bookmark Institusi |
| Aktor utama | Pengguna Terdaftar |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | BMK-01–BMK-02 |
| BPMN terkait | `GW_UserFitur`, `Flow_U9`, `Task_U3_Bookmark`, `Flow_U13`, `Task_U3_Simpan`, `Flow_U17`, `GW_UserLanjut` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Memungkinkan pengguna menyimpan institusi yang ingin dipantau sehingga mudah diakses kembali tanpa mencari ulang di direktori publik.

## 2. Aktor, Akses, dan Dependensi

- **Pengguna Terdaftar:** satu-satunya aktor; wajib login. Guest melalui auth gate.
- **Dependensi:** data institusi aktif dari [PRD-12](PRD-12-kelola-institusi.md); halaman detail publik dari [PRD-02](PRD-02-direktori-dan-skor-publik.md).

## 3. Alur dan Aturan Bisnis

1. Pengguna membuka halaman detail institusi publik atau daftar institusi.
2. Pengguna menekan tombol bookmark → sistem melakukan toggle:
   - belum bookmark → tambah;
   - sudah bookmark → hapus.
3. Hanya institusi yang ada di master yang dapat di-bookmark. Institusi nonaktif tidak muncul sebagai item baru di daftar bookmark; bookmark lama ditandai tidak tersedia atau disembunyikan (default: ditandai “tidak tersedia”).
4. Unik per pasangan `(user_id, institution_id)`; constraint unik mencegah duplikasi request bersamaan.
5. Pengguna dapat melihat daftar bookmark miliknya dengan tautan ke detail institusi; bookmark bersifat privat dan tidak memengaruhi skor, upvote, atau antrean.
6. Respons toggle mengembalikan state `bookmarked` terbaru.

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| BMK-01 | Toggle bookmark institusi untuk pengguna login; unik per pengguna/institusi; respons state terbaru. | Must |
| BMK-02 | Halaman daftar bookmark milik pengguna dengan tautan ke detail institusi; hanya data bookmark milik sendiri yang dapat diakses. | Must |

## 5. Data Terkait

`bookmarks` (`user_id`, `institution_id`, `created_at`; unik `(user_id, institution_id)`), `institutions`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-BMK-01 | Pengguna menekan bookmark → institusi muncul di daftar bookmark; menekan lagi → hilang dari daftar; request ganda tidak menciptakan duplikat. |
| AC-BMK-02 | Pengguna tidak dapat melihat atau memengaruhi bookmark pengguna lain; guest diarahkan ke auth gate terlebih dahulu. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: folder/koleksi bookmark, notifikasi perubahan institusi yang di-bookmark, ekspor daftar bookmark.
- Dependensi: PRD-01, PRD-02, PRD-12.

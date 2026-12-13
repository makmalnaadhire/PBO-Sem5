# Product Requirements Document (PRD) — EduTrax

| Atribut | Keterangan |
| :--- | :--- |
| **Nama Produk** | EduTrax |
| **Jenis Produk** | Aplikasi Web Platform Audit & Transparansi Aksesibilitas Infrastruktur Fisik |
| **Versi Dokumen** | 1.0 |
| **Status** | Final Draft |

---

## 1. Ringkasan Produk

**EduTrax** adalah platform berbasis web untuk mengelola audit kepatuhan aksesibilitas **bangunan dan infrastruktur fisik** pada berbagai institusi—mencakup lembaga pendidikan (sekolah, perguruan tinggi, pusat pelatihan) serta gedung layanan publik terkait.

Platform ini memadukan **Multi-Step Smart Audit Checklist** berbasis zona bangunan bagi auditor resmi dengan mekanisme **pelaporan dan konfirmasi kendala dari publik**. Melalui kombinasi tersebut, hasil audit menjadi terstandar, skor kepatuhan dapat dihitung secara *real-time*, dan data kesiapan fasilitas ramah disabilitas tersedia secara transparan bagi masyarakat.

### Tujuan Utama
1. Menstandarkan proses audit aksesibilitas fasilitas fisik antar-institusi melalui daftar periksa bertahap dan perhitungan skor kepatuhan otomatis.
2. Menyediakan direktori informasi kondisi fasilitas fisik ramah disabilitas yang akurat dan mudah diakses masyarakat sebelum berkunjung ke suatu lokasi.
3. Menghubungkan laporan kendala fisik dari pengunjung langsung ke antrean kerja auditor dengan mekanisme **Konfirmasi Laporan** (*upvote*) sebagai indikator prioritas lapangan.

---

## 2. Latar Belakang Masalah & Solusi

| Permasalahan di Lapangan | Solusi EduTrax |
| :--- | :--- |
| Audit aksesibilitas bangunan fisik masih banyak dilakukan secara manual menggunakan formulir kertas, Excel, atau PDF sehingga indikator penilaian tidak seragam dan riwayat audit sulit dilacak. | Menyediakan **Multi-Step Smart Audit Checklist** terstruktur per zona bangunan dengan bobot standar dan kalkulasi skor kepatuhan secara *real-time*. |
| Penyandang disabilitas dan masyarakat umum kesulitan memastikan ketersediaan serta kelayakan fasilitas fisik (seperti *ramp*, lift, atau toilet aksesibel) sebelum mendatangi sebuah gedung. | Menyediakan **Direktori Transparansi Fasilitas** yang menampilkan skor kepatuhan, rincian fasilitas yang memenuhi standar, serta tanggal audit terakhir. |
| Fasilitas fisik yang rusak, terhalang, atau tidak sesuai standar sering kali lambat ditangani karena tidak ada saluran pelaporan terstruktur yang mengukur tingkat urgensinya. | Menghadirkan fitur **Lapor Kendala Fisik** dan **Konfirmasi Laporan** (*"Saya juga mengalami ini"*) agar auditor dapat memprioritaskan kendala yang paling banyak dialami pengunjung. |

---

## 3. Analisis Kompetitor & Fitur Pembeda

| Aspek Perbandingan | Google Maps (Info Aksesibilitas) | Wheelmap / Peta Inklusif Umum | Audit Manual (Excel / Kertas) | **EduTrax** |
| :--- | :--- | :--- | :--- | :--- |
| **Checklist Audit Terstandar per Zona** | Tidak (hanya label biner sederhana) | Tidak (3 status warna umum) | Manual, format tidak seragam | **Ya (multi-step per zona fisik)** |
| **Skor Kepatuhan Real-Time** | Tidak | Tidak | Dihitung manual | **Ya (otomatis per zona & total)** |
| **Verifikasi oleh Auditor Terdaftar** | Tidak (ulasan umum bebas) | Tidak (*crowdsourcing* terbuka) | Ya, namun tidak terpublikasi | **Ya (verifikasi auditor tervalidasi)** |
| **Pelaporan & Konfirmasi Kendala Publik** | Ulasan bebas, tidak terstruktur | Sebatas ubah status tempat | Tidak ada | **Ya (dengan fitur konfirmasi/*upvote*)** |
| **Riwayat Audit & Ekspor Laporan Resmi** | Tidak ada | Tidak ada | Arsip tersebar | **Ya (PDF/CSV per periode audit)** |

### Fitur Pembeda Utama (*Unique Selling Proposition*)
1. **Audit Fisik Berbasis Zona Bangunan:** Pemeriksaan dikelompokkan secara sistematis dari akses eksterior, sirkulasi dalam gedung, fasilitas sanitasi dan ruang layanan, hingga penanda informasi dan evakuasi.
2. **Sinergi Verifikasi Auditor & Konfirmasi Publik:** Pengunjung melaporkan kendala nyata di lapangan, pengguna lain dapat menekan tombol **Konfirmasi Laporan** (maksimal 1 konfirmasi per akun), lalu auditor memprioritaskan laporan dengan konfirmasi tertinggi untuk ditindaklanjuti dalam sesi audit resmi.
3. **Skoring Real-Time & Bukti Foto Lapangan:** Setiap poin *checklist* dilengkapi unggahan foto bukti kondisi fisik serta menghasilkan skor kepatuhan secara langsung saat pengisian berlangsung.
4. **Antarmuka Inklusif & Multi-Bahasa:** Aplikasi dirancang dengan kontras warna tinggi (*high-contrast*) agar mudah dibaca serta mendukung peralihan Bahasa Indonesia dan Bahasa Inggris.

---

## 4. Peran Pengguna & Matriks Hak Akses

EduTrax menerapkan pola **Auth Gate** bergaya media sosial: pengunjung tanpa akun (**Guest**) hanya memiliki akses baca (*read-only*). Setiap klik pada tombol interaksi (melapor kendala, mengonfirmasi laporan, atau menyimpan institusi) akan diarahkan ke layar Login atau Registrasi Akun.

| Fitur / Akses | Guest *(Tanpa Login)* | Pengguna Terdaftar (`public_user`) | Institutional Auditor (`auditor`) | Super Admin (`super_admin`) |
| :--- | :---: | :---: | :---: | :---: |
| Lihat direktori, cari & filter fasilitas institusi | Ya | Ya | Ya | Ya |
| Lihat detail skor per zona & laporan terverifikasi | Ya | Ya | Ya | Ya |
| Daftar akun pengguna umum (aktif otomatis) | Ya | — | — | — |
| Lapor kendala fasilitas fisik + unggah foto bukti | *Auth Gate* | Ya | Tidak | Tidak |
| Konfirmasi / dukung laporan pengguna lain | *Auth Gate* | Ya | Tidak | Tidak |
| Simpan (*Bookmark*) institusi | *Auth Gate* | Ya | Tidak | Tidak |
| Pantau status riwayat laporan sendiri | Tidak | Ya | Tidak | Tidak |
| Tinjau & ubah status laporan publik | Tidak | Tidak | Ya | Ya |
| Jalankan *multi-step audit checklist* & terbitkan skor | Tidak | Tidak | Ya | Tidak |
| Ekspor laporan kepatuhan (PDF/CSV) | Ringkasan | Ringkasan | Penuh | Penuh |
| Kelola data institusi & master indikator *checklist* | Tidak | Tidak | Tidak | Ya |
| Verifikasi akun Auditor & moderasi laporan | Tidak | Tidak | Tidak | Ya |

---

## 5. Kebutuhan Fungsional (*Functional Requirements*)

### Modul A — Autentikasi, Otorisasi & *Auth Gate*
* **FR-01 (Registrasi Pengguna Umum):** Pengunjung dapat mendaftar akun `public_user` dengan mengisi nama lengkap, email, dan kata sandi. Akun langsung aktif setelah validasi berhasil.
* **FR-02 (Registrasi & Verifikasi Auditor):** Calon auditor mendaftar dengan melampirkan identitas serta kredensial penugasan. Status akun otomatis `pending` hingga disetujui oleh **Super Admin**.
* **FR-03 (Auth Gate Interaksi):** Saat **Guest** menekan tombol *Lapor Kendala*, *Konfirmasi Laporan*, atau *Simpan Institusi*, sistem mencegat aksi tersebut dan menampilkan halaman Login dengan tautan Daftar Akun. Setelah berhasil masuk, pengguna dikembalikan ke halaman/aksi semula.
* **FR-04 (Role-Based Access Control):** Rute dashboard internal (`/dashboard/auditor`, `/dashboard/admin`) dilindungi di sisi server dan mengarahkan pengguna secara otomatis sesuai perannya.

### Modul B — Direktori Publik & Transparansi Fasilitas
* **FR-05 (Direktori & Pencarian):** Semua pengguna dapat mencari institusi berdasarkan nama institusi/gedung, jenis institusi, dan lokasi (teks wilayah/kota).
* **FR-06 (Filter Fasilitas Fisik):** Pengguna dapat memfilter institusi berdasarkan kategori status kepatuhan (*Patuh*, *Perlu Perbaikan*, *Kritis*) serta ketersediaan fasilitas utama (jalur landai/*ramp*, lift, toilet disabilitas, *guiding block*, parkir khusus, atau penanda braille).
* **FR-07 (Profil Detail Institusi):** Menampilkan skor kepatuhan total, rincian skor per zona bangunan, tanggal audit terakhir, daftar fasilitas yang memenuhi standar, serta daftar laporan kendala publik yang telah terverifikasi.

### Modul C — Interaksi Pengguna Terdaftar (`public_user`)
* **FR-08 (Kirim Laporan Kendala Fisik):** Pengguna dapat mengirim laporan kendala pada institusi tertentu dengan memilih zona fasilitas (**Akses Masuk & Parkir**, **Sirkulasi Internal**, **Toilet & Ruang Layanan**, atau **Penanda & Evakuasi**), mengisi judul kendala, detail lokasi spesifik (gedung/lantai), deskripsi, dan mengunggah foto kondisi lapangan.
* **FR-09 (Konfirmasi Laporan / *Upvote*):** Pengguna terdaftar dapat menekan tombol **"Konfirmasi / Saya Juga Mengalami"** pada laporan milik pengguna lain. Sistem membatasi maksimal **1 konfirmasi per akun untuk setiap laporan** (dapat dibatalkan/*toggle*) dan memperbarui jumlah konfirmasi secara *real-time*.
* **FR-10 (Pelacakan Status Laporan):** Pengguna dapat melihat daftar seluruh laporan yang pernah dikirim beserta progres statusnya: `Menunggu Tinjauan` → `Ditinjau Auditor` → `Masuk Jadwal Audit` → `Selesai` (atau `Ditolak` disertai catatan alasan).
* **FR-11 (Simpan / *Bookmark* Institusi):** Pengguna dapat menandai institusi pada halaman daftar tersimpan untuk memantau pembaruan skor audit terbaru.

### Modul D — Workspace Audit & Peninjauan Laporan (`auditor`)
* **FR-12 (Antrean Laporan Publik Berbasis Prioritas):** Auditor dapat melihat daftar laporan publik dan mengurutkannya berdasarkan **jumlah konfirmasi terbanyak**, zona fasilitas, atau tanggal masuk untuk memvalidasi serta memperbarui status laporan.
* **FR-13 (Multi-Step Smart Audit Checklist Fisik):** Auditor menjalankan sesi audit bangunan melalui formulir 4 tahap:
  1. **Tahap 1 — Setup Audit:** Memilih institusi, cakupan gedung/area, periode audit, serta menautkan laporan publik terkait (opsional).
  2. **Tahap 2 — Zona Eksterior & Akses Masuk:** Memeriksa parkir disabilitas, jalur pemandu (*guiding block*), jalur landai (*ramp*), dan lebar/mekanisme pintu utama.
  3. **Tahap 3 — Zona Sirkulasi Internal & Fasilitas Utama:** Memeriksa lebar koridor, akses lift/tangga, aksesibilitas ruang layanan/kelas, serta kelengkapan toilet ramah disabilitas.
  4. **Tahap 4 — Zona Informasi, Evakuasi & Bukti:** Memeriksa papan penanda (*signage*/braille), jalur evakuasi darurat, mengunggah foto bukti temuan, dan menuliskan rekomendasi perbaikan.
* **FR-14 (Kalkulasi Skor Real-Time):** Sistem secara otomatis menghitung persentase skor per zona fisik dan Skor Kepatuhan Total berdasarkan bobot indikator selama pengisian berlangsung.
* **FR-15 (Publikasi & Ekspor Laporan):** Auditor memfinalisasi sesi audit untuk memperbarui skor publik institusi secara otomatis serta mengekspor laporan hasil audit resmi dalam format PDF atau CSV.

### Modul E — Administrasi Sistem (`super_admin`)
* **FR-16 (Manajemen Master Institusi):** Super Admin dapat menambah, mengubah, dan menonaktifkan data institusi yang tampil di direktori platform.
* **FR-17 (Manajemen Master Zona & Indikator Checklist):** Super Admin dapat mengelola zona bangunan, butir indikator pemeriksaan fisik, dan bobot penilaian yang dipakai pada formulir audit.
* **FR-18 (Persetujuan Auditor & Moderasi):** Super Admin meninjau dan menyetujui atau menolak pengajuan akun Auditor, serta memoderasi atau menghapus laporan publik yang terindikasi *spam* atau tidak relevan.

---

## 6. Alur Utama Sistem (*High-Level Flows*)

1. **Alur Interaksi Publik & *Auth Gate*:**
   Guest membuka direktori → melihat detail institusi → mengklik *Lapor Kendala* / *Konfirmasi Laporan* / *Simpan* → dicegat *Auth Gate* (Login atau Daftar) → setelah terautentikasi, aksi disimpan ke database dan langsung tercermin pada tampilan publik.
2. **Alur Eskalasi Laporan ke Audit Resmi:**
   Pengguna terdaftar mengirim laporan kendala fisik → pengguna lain mengonfirmasi laporan yang sama → jumlah konfirmasi meningkat → laporan naik ke urutan teratas antrean Auditor → Auditor memvalidasi status laporan dan menautkannya ke sesi *Multi-Step Audit* → setelah audit selesai, skor institusi diperbarui dan status laporan berubah menjadi `Selesai`.
3. **Alur Registrasi & Verifikasi Auditor:**
   Calon auditor mendaftar → status akun `pending` → Super Admin memverifikasi kredensial → akun disetujui menjadi `active` → Auditor memperoleh akses ke dashboard audit.

---

## 7. Kebutuhan Non-Fungsional (*Non-Functional Requirements*)

| Kategori | Spesifikasi |
| :--- | :--- |
| **Aksesibilitas & Usability UI** | Antarmuka web menggunakan skema warna kontras tinggi (*high-contrast*), ukuran tipografi terbaca jelas, navigasi konsisten, dan dapat dioperasikan penuh menggunakan keyboard. |
| **Multi-Bahasa** | Mendukung peralihan bahasa **Indonesia (ID)** dan **Inggris (EN)** secara dinamis di seluruh halaman aplikasi. |
| **Keamanan & Validasi Data** | Validasi seluruh input di sisi server menggunakan skema ketat (Zod), enkripsi (*hashing*) kata sandi, proteksi rute berbasis peran, serta *unique constraint* pada database untuk mencegah duplikasi konfirmasi laporan per akun. |
| **Responsivitas Lapangan** | Optimal digunakan pada perangkat seluler (*mobile-first*) untuk memudahkan auditor mengisi *checklist* dan memotret bukti saat berkeliling gedung, serta tetap lega pada layar desktop untuk pengelolaan dashboard dan ekspor laporan. |
| **Performa** | Halaman direktori publik dimuat dalam waktu kurang dari 2 detik pada koneksi standar; perhitungan skor *checklist* diperbarui seketika di sisi klien sebelum dikirim ke server. |

---

## 8. Batasan Ruang Lingkup (*Out of Scope*)

Untuk menjaga fokus pengembangan produk, hal-hal berikut tidak termasuk dalam cakupan versi ini:
1. Audit aksesibilitas layanan digital (seperti evaluasi situs web, performa halaman, atau pengujian aplikasi seluler), karena platform difokuskan sepenuhnya pada infrastruktur fisik bangunan.
2. Transaksi pembayaran, paket langganan berbayar, atau penagihan biaya jasa audit.
3. Sistem navigasi peta GPS *turn-by-turn* secara *real-time* di dalam ruangan (*indoor navigation*).
4. Fitur kolom komentar bebas atau forum diskusi terbuka pada laporan publik (interaksi antar-pengguna dibatasi pada **Konfirmasi Laporan** guna mencegah *spam* dan menjaga fokus data).

---

## 9. Arsitektur Teknis & Metrik Keberhasilan

### Rencana Stack Teknologi
* **Frontend & Full-Stack Framework:** Next.js (App Router) dengan TypeScript
* **Styling:** Tailwind CSS (responsif & tema kontras tinggi)
* **Database & ORM:** PostgreSQL / MySQL dengan Prisma ORM
* **Validasi & Mutasi Data:** Zod + Next.js Server Actions
* **Lokalisasi:** React Context API (ID/EN)

### Metrik Keberhasilan (*Success Metrics*)
* **Kelengkapan Siklus Audit:** Auditor mampu menyelesaikan 4 tahap *checklist* fisik beserta unggahan bukti hingga menerbitkan laporan PDF/CSV tanpa kegagalan validasi.
* **Efektivitas Prioritas Lapangan:** Laporan kendala fisik dengan jumlah konfirmasi terbanyak tersortir akurat di antrean auditor dan dapat ditautkan ke sesi audit resmi.
* **Konsistensi Hak Akses:** Pengunjung tanpa akun (*Guest*) selalu diarahkan melalui *Auth Gate* saat mencoba berinteraksi dan dapat melanjutkan aksinya setelah proses autentikasi selesai.
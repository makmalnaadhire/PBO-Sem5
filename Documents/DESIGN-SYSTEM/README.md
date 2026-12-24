# EduTrax Design System: Hijau Metalik

Acuan visual EduTrax. Warna hanya berasal dari token, font tunggal Plus Jakarta Sans, dan komponen inti ada di aplikasi web.

## Token warna

File sumber: `apps/web/src/app/tokens.css` (diimpor dari `globals.css` setelah Tailwind).

- Mode terang dan gelap diatur lewat `[data-theme="light"]` dan `[data-theme="dark"]`.
- Warna utama: `--bg`, `--surface`, `--line`, `--input-line`, `--text`, `--text-muted`, `--primary`, `--on-primary`.
- Tombol utama: `--primary-button` (gradient hijau metalik). Tombol utama selalu memakai background ini; teks memakai `--on-primary`.
- Cat metalik: `--paint-base`, `--paint-body`, `--paint-lit`, `--paint-shadow`, `--paint-glint`, `--on-paint`, `--on-paint-muted`.
- Skor: `--score` (kuning) dan `--on-score` (teks gelap di atas kuning).
- Status laporan: sembilan pasang token `--status-*` (`submitted`, `assigned`, `in-review`, `in-audit`, `pending-monitor`, `revision-required`, `published`, `rejected`, `archived`) ditambah `--status-border`.
- Jangan menulis kode HEX di komponen; gunakan token melalui variabel CSS atau utility Tailwind hasil `@theme inline`.

## Komponen

- `apps/web/src/components/MetallicPaint.tsx`: lapisan cat metalik SVG. Letakkan sebagai anak pertama elemen ber-class `paint-surface`. Varian:
  - `tall`: bagian atas direktori dan detail institusi.
  - `short`: header halaman lain, menu samping admin, panel ringkasan admin.
- `apps/web/src/components/ScoreTape.tsx`: meteran skor 0-100. Selalu tampilkan angka skor sebagai teks di dekatnya. Gunakan `onPaint` bila berada di atas permukaan cat metalik.
- `apps/web/src/components/status-badge.tsx`: `StatusBadge` untuk sembilan status laporan. Selalu ikon + label + warna token status. Hanya status `published` ("Terbit") yang memakai latar penuh.
- `apps/web/src/components/state-pill.tsx`: pill status non-laporan (akun, institusi, template, peran) dengan ikon dan token status yang sesuai, bukan warna penuh.
- `apps/web/src/lib/score.ts`: satu-satunya konfigurasi kategori skor: `Kurang` (0-49), `Cukup` (50-69), `Baik` (70-89), `Sangat baik` (90-100). Ambang memakai `< 50`, `< 70`, `< 90` agar desimal tidak jatuh di celah.

## Aturan pemakaian

- Pakai `paint-surface` hanya pada area yang ditentukan: hero direktori/detail institusi (`tall`), header halaman, sidebar admin, dan panel ringkasan admin (`short`). Kartu, tabel, dan formulir tetap memakai `surface-panel` atau permukaan polos.
- Jangan menaruh garis pantulan di belakang teks. Garis disembunyikan di layar sempit (`<= 760px`), pada sidebar admin, panel ringkasan admin, dan hero detail institusi karena garis memotong teks kategori skor; kontras teks di atas cat tetap diukur ulang.
- Tombol utama memakai `.btn-primary`; tombol sekunder `.btn-secondary`. Di atas cat metalik gunakan `.on-paint-control` / `.on-paint-link`.
- Link teks memakai `.link-inline`; navigasi memakai `.nav-link` atau `.admin-nav-link`.
- Formulir memakai `.field-label`, `.field-hint`, `.field-error`, dan `.input-control`; jangan menghapus label, petunjuk, atau pesan galat.
- Fokus keyboard memakai `:focus-visible` 3px. Di atas cat metalik dan panel skor kuning, warna fokus menyesuaikan agar tetap terlihat.
- Ukuran area sentuh minimal 44px; tombol, input, tab, dan tautan mengikuti ketentuan ini.
- Semua teks UI berbahasa Indonesia. Jangan memakai data contoh dari mockup; ambil data dari API dan hilangkan elemen yang datanya tidak tersedia.

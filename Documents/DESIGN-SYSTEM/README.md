# EduTrax Design System: Biru Tua dan Kuning Meteran

Acuan visual EduTrax. Warna hanya berasal dari token, font tunggal Plus Jakarta Sans, dan komponen inti ada di aplikasi web.

## Token warna

File sumber: `apps/web/src/app/tokens.css` (diimpor dari `globals.css` setelah Tailwind).

- Mode terang dan gelap diatur lewat `[data-theme="light"]` dan `[data-theme="dark"]`; `html` memakai `color-scheme: light/dark` agar scrollbar dan kontrol bawaan browser ikut tema.
- Warna utama: `--bg`, `--surface`, `--line`, `--track`, `--input-line`, `--text`, `--text-muted`, `--primary`, `--on-primary`.
- Tombol utama: `--primary-button` berupa warna polos (bukan gradasi); teks memakai `--on-primary`. Hover memakai `--paint-lit` agar teks tetap terbaca di kedua mode.
- Permukaan biru tua: `.paint-surface` memakai warna polos `--paint-base`, dengan `--paint-body`, `--paint-shadow`, `--paint-lit`, `--paint-glint`, `--on-paint`, `--on-paint-muted` untuk kontrol dan aksen di atasnya. Tidak ada gradasi, garis cahaya, atau bintik.
- Skor: `--score` (kuning) dan `--on-score` (teks gelap di atas kuning). Kuning dipakai untuk skor, pita ukur, menu aktif, fokus, dan tombol yang memang kuning.
- Status laporan: sembilan pasang token `--status-*` (`submitted`, `assigned`, `in-review`, `in-audit`, `pending-monitor`, `revision-required`, `published`, `rejected`, `archived`) ditambah `--status-border`. Hijau hanya dipakai untuk tanda berhasil (centang tahap “Selesai” dan centang sukses setelah terbit memakai `--status-published-bg` dan `--status-published-fg`) serta status laporan.
- Jangan menulis kode HEX di komponen; gunakan token melalui variabel CSS atau utility Tailwind hasil `@theme inline`.

## Komponen

- `apps/web/src/components/accessibility-menu.tsx`: tombol ikon 44x44px (`2.75rem`), sudut 8px, gaya `.on-paint-control`/`.accessibility-trigger`, `aria-label="Tampilan dan aksesibilitas"`, SVG figur orang bertangan terbuka di dalam lingkaran (`aria-hidden`). Tooltip tampil saat hover/fokus, ditutup dengan Esc, dan dijepit di dalam layar. Panel “Tampilan dan aksesibilitas” berisi tema (Terang/Gelap/Ikuti perangkat), animasi, ukuran teks (Normal 100%, Besar 115%, Sangat besar 130% lewat `font-size` persen di `html`), jarak teks (Normal/Longgar), garis bawahi semua tautan (navigasi/kartu, bukan tombol), dan “Kembalikan ke bawaan”. Satu tombol per halaman: paling kanan di header publik/auditor (di HP di samping tombol Menu, di luar menu) dan sebaris dengan logo di sidebar admin.
- `apps/web/src/components/brand-mark.tsx`: logo EduTrax, huruf T putih dan E biru muda yang berbagi satu tiang di atas kotak biru. Warnanya tetap di kedua mode (`#3B7BE0`, `#BFD7FF`, `#FFFFFF`) dan menjadi satu-satunya pengecualian aturan warna HEX. Ukuran memakai `rem`. Gambar yang sama dipakai di `apps/web/src/app/icon.svg` dan `favicon.ico`.
- `apps/web/src/components/hero-scene.tsx`: ilustrasi gedung dengan ramp 1:12 dan pintu 90 cm di hero direktori dan halaman 404, mengisi sisi kanan (mulai 1024px) dan kiri (mulai 1536px) sampai tepi layar. Di bawah 1024px tidak tampil. Semua warnanya dari token; kuning hanya untuk pita ukur.
- `apps/web/src/components/info-page.tsx`: kerangka halaman informasi publik `/tentang`, `/cara-kerja`, dan `/bantuan`. Tautannya ada di header publik (Cara kerja, Tentang) dan kaki halaman (semuanya).
- `apps/web/src/components/stage-tape.tsx` dan `score-example.tsx`: pita bobot empat tahap dan contoh hitungan skor di `/cara-kerja`. Datanya dari `apps/web/src/lib/audit-guide.ts`, yang harus disamakan dengan `apps/api/prisma/seed.ts` bila indikator atau bobot bawaan berubah.
- `apps/web/src/components/reveal.tsx`: pembungkus `div`/`section`/`article` yang memunculkan isi saat pertama kali tergulir ke layar (dipakai di rincian zona dan laporan warga). Isi tetap terlihat bila animasi dikurangi.
- `apps/web/src/components/modal-dialog.tsx`: panel dialog dibatasi tinggi layar dikurangi margin dan dapat digulir; pada panel aksesibilitas, judul dan tombol Tutup berada di luar area gulir sehingga selalu terlihat.
- `apps/web/src/components/theme-toggle.tsx`: dihapus; tema diatur dari panel “Tampilan dan aksesibilitas” lewat `lib/theme.ts`.
- `apps/web/src/components/ScoreTape.tsx`: meteran skor 0-100. Selalu tampilkan angka skor sebagai teks di dekatnya. Gunakan `onPaint` bila berada di atas permukaan biru tua.
- `apps/web/src/components/status-badge.tsx`: `StatusBadge` untuk sembilan status laporan. Selalu ikon + label + warna token status. Hanya status `published` ("Terbit") yang memakai latar penuh.
- `apps/web/src/components/state-pill.tsx`: pill status non-laporan (akun, institusi, template, peran) dengan ikon dan token status yang sesuai, bukan warna penuh.
- `apps/web/src/lib/score.ts`: satu-satunya konfigurasi kategori skor: `Kurang` (0-49), `Cukup` (50-69), `Baik` (70-89), `Sangat baik` (90-100). Ambang memakai `< 50`, `< 70`, `< 90` agar desimal tidak jatuh di celah.

## Aturan pemakaian

- Pakai `paint-surface` hanya pada area yang ditentukan: hero direktori/detail institusi, halaman 404, header halaman, sidebar admin, dan panel ringkasan admin. Semua area tersebut memakai warna polos `var(--paint-base)`. Kartu, tabel, dan formulir tetap memakai `surface-panel` atau permukaan polos.
- Isi header publik dan auditor memakai lebar layar penuh (logo di ujung kiri, menu di ujung kanan, jarak tepi 20 sampai 32px). Isi halaman memakai kelas `.page-container`: lebar maksimal 1352px dengan jarak tepi yang sama dengan header, sehingga sejajar dengan logo di layar sampai sekitar 1366px. Header auditor memakai `.site-bar` yang sama dengan header publik, dengan `data-area="auditor"` untuk batas peringkasannya.
- Jangan menambah gradasi, garis cahaya, bintik, bayangan besar, atau efek kaca di mana pun.
- Tombol utama memakai `.btn-primary` (latar polos); tombol sekunder `.btn-secondary`. Di atas permukaan biru tua gunakan `.on-paint-control` / `.on-paint-link`.
- Preferensi tampilan disimpan di `localStorage` dan diterapkan `bootstrapScript` sebelum halaman tampil: `edutrax-theme` (`light`/`dark`/`system`, default `system`; `data-theme` berisi hasil akhir), `edutrax-motion`, `edutrax-text-size` (`normal`/`large`/`xlarge`), `edutrax-text-spacing` (`normal`/`loose`), dan `edutrax-underline-links` (`on`/`off`). Preferensi tersinkron antar-tab lewat event `storage`, aman saat `localStorage` tidak tersedia, dan tema `system` langsung mengikuti perubahan `prefers-color-scheme`. Animasi sapuan tema hanya berjalan saat pengguna memilih dengan animasi penuh, dimulai dari pilihan yang ditekan; perubahan perangkat tidak memakai sapuan.
- Daftar `ol`/`ul` dengan kelas `divide-y`, baris tabel, dan `.timeline` di dalam `#konten` otomatis masuk bergiliran.
- Animasi masuk (halaman, hero, baris direktori, dialog) ditulis di bagian akhir `globals.css`. Setiap aturan harus dibatasi `html[data-motion="full"]`, berjalan sekali, dan selesai di bawah 5 detik; hanya kerangka pemuatan dan spinner yang boleh berulang, selama data dimuat. Keadaan akhir animasi harus sama dengan tampilan tanpa animasi.
- Ukuran font memakai `rem`, bukan `px` (contoh `text-[0.9375rem]`, `text-[1.375rem]`, `text-[5.75rem]`). Jarak Longgar memakai `line-height` 1.5 `!important`, `letter-spacing` 0.12em, `word-spacing` 0.16em, dan jarak antarparagraf 2em untuk mengalahkan `leading-*`/`tracking-*`, kecuali digit odometer dan pita skor (`.score-odometer-frame`, `.score-tape`). Garis bawahi tautan mengecualikan tautan bergaya tombol (`class` mengandung `btn-`).
- Link teks memakai `.link-inline`; navigasi memakai `.nav-link` atau `.admin-nav-link`.
- Formulir memakai `.field-label`, `.field-hint`, `.field-error`, dan `.input-control`; jangan menghapus label, petunjuk, atau pesan galat.
- Fokus keyboard memakai `:focus-visible` 3px. Di atas permukaan biru tua dan panel skor kuning, warna fokus menyesuaikan agar tetap terlihat.
- Ukuran area sentuh minimal 44px; tombol, input, tab, dan tautan mengikuti ketentuan ini.
- Semua teks UI berbahasa Indonesia. Jangan memakai data contoh dari mockup; ambil data dari API dan hilangkan elemen yang datanya tidak tersedia.

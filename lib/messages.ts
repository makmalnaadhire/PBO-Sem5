import { COMPLIANCE_LABEL, COMPLIANCE_LABEL_EN, REPORT_STATUS_LABEL, REPORT_STATUS_LABEL_EN } from "./labels";
import type { UiLanguage } from "./localization";

// Server action & skema Zod mengembalikan pesan dalam Bahasa Indonesia (sumber tunggal).
// Klien menerjemahkannya ke EN lewat kamus ini saat mode EN aktif.
// Setiap pesan baru di app/actions/*, lib/report-schema.ts, atau lib/image-storage.ts
// wajib ditambahkan di sini agar tetap dwibahasa.
const MESSAGES_EN: Record<string, string> = {
  // Auth
  "Email tidak valid": "Invalid email address",
  "Kata sandi wajib diisi": "Password is required",
  "Email atau kata sandi salah": "Incorrect email or password",
  "Akun auditor Anda masih menunggu persetujuan Super Admin.": "Your auditor account is still awaiting Super Admin approval.",
  "Pendaftaran akun auditor Anda ditolak oleh Super Admin.": "Your auditor registration was rejected by the Super Admin.",
  "Akun Anda dinonaktifkan.": "Your account has been deactivated.",
  "Nama minimal 2 karakter": "Name must be at least 2 characters",
  "Nama maksimal 100 karakter": "Name must be at most 100 characters",
  "Email maksimal 100 karakter": "Email must be at most 100 characters",
  "Kata sandi minimal 8 karakter": "Password must be at least 8 characters",
  "Kata sandi maksimal 72 karakter": "Password must be at most 72 characters",
  "Konfirmasi kata sandi tidak sama": "Password confirmation does not match",
  "Pilih jenis akun": "Choose an account type",
  "Tautan kredensial wajib diisi (URL http/https)": "Credential link is required (http/https URL)",
  "Email sudah terdaftar": "Email is already registered",
  "Pendaftaran auditor berhasil. Akun Anda berstatus pending dan baru dapat masuk setelah disetujui Super Admin.":
    "Auditor registration successful. Your account is pending and can sign in once approved by the Super Admin.",

  // Laporan publik & interaksi
  "Institusi tidak valid": "Invalid building",
  "Pilih zona audit": "Choose an audit zone",
  "Judul minimal 5 karakter": "Title must be at least 5 characters",
  "Judul maksimal 200 karakter": "Title must be at most 200 characters",
  "Detail lokasi wajib diisi": "Location details are required",
  "Detail lokasi maksimal 150 karakter": "Location details must be at most 150 characters",
  "Deskripsi minimal 10 karakter": "Description must be at least 10 characters",
  "Deskripsi maksimal 3000 karakter": "Description must be at most 3000 characters",
  "Foto bukti wajib diunggah": "An evidence photo is required",
  "Ukuran foto maksimal 5 MB": "Photo must be at most 5 MB",
  "Format foto harus JPG, PNG, atau WebP": "Photo must be JPG, PNG, or WebP",
  "Institusi tidak ditemukan atau tidak aktif.": "Building not found or inactive.",
  "Zona audit tidak valid": "Invalid audit zone",
  "Foto bukti gagal disimpan. Silakan coba lagi.": "Evidence photo could not be saved. Please try again.",
  "Laporan gagal disimpan. Silakan coba lagi.": "Report could not be saved. Please try again.",
  "Laporan kendala berhasil dikirim dan menunggu tinjauan auditor.": "Your report was submitted and is awaiting auditor review.",
  "Konfirmasi gagal diperbarui. Silakan coba lagi.": "Could not update the confirmation. Please try again.",
  "Simpanan gagal diperbarui. Silakan coba lagi.": "Could not update saved buildings. Please try again.",

  // Unggahan foto
  "Ukuran foto bukti harus lebih dari 0 dan maksimal 5 MB.": "Evidence photo must be larger than 0 and at most 5 MB.",
  "Format foto bukti harus JPG, PNG, atau WebP.": "Evidence photo must be JPG, PNG, or WebP.",
  "Isi file bukan gambar JPG, PNG, atau WebP yang valid.": "The file is not a valid JPG, PNG, or WebP image.",

  // Auditor
  "Pilih institusi yang valid": "Choose a valid building",
  "Cakupan area minimal 3 karakter": "Area scope must be at least 3 characters",
  "Cakupan area maksimal 150 karakter": "Area scope must be at most 150 characters",
  "Periode audit wajib diisi": "Audit period is required",
  "Periode audit maksimal 50 karakter": "Audit period must be at most 50 characters",
  "Alasan penolakan wajib diisi.": "A rejection reason is required.",
  "Alasan penolakan maksimal 1000 karakter": "Rejection reason must be at most 1000 characters",
  "Pastikan laporan yang dipilih berasal dari institusi ini dan belum ditautkan ke audit lain.":
    "Make sure the selected reports belong to this building and are not linked to another audit.",
  "Laporan ini tidak lagi tersedia untuk ditinjau.": "This report is no longer available for review.",
  "Status laporan sudah berubah. Muat ulang antrean.": "The report status has changed. Reload the queue.",
  "ID audit tidak valid.": "Invalid audit ID.",
  "Audit tidak ditemukan.": "Audit not found.",
  "Audit yang sudah dipublikasikan tidak dapat diubah.": "A published audit cannot be changed.",
  "Rekomendasi maksimal 5000 karakter": "Recommendations must be at most 5000 characters",
  "Rekomendasi tidak valid.": "Invalid recommendations.",
  "Tidak ada indikator audit aktif.": "There are no active audit indicators.",
  "Salah satu laporan tidak tersedia untuk ditautkan ke audit ini.": "One of the reports cannot be linked to this audit.",
  "Status checklist tidak valid.": "Invalid checklist status.",
  "Catatan maksimal 2500 karakter.": "Notes must be at most 2500 characters.",
  "Foto maksimal 5 MB.": "Photo must be at most 5 MB.",
  "Pilih status untuk setiap indikator, termasuk Tidak berlaku jika memang tidak relevan, sebelum publikasi.":
    "Choose a status for every indicator, including Not applicable where relevant, before publishing.",
  "Foto bukti audit gagal disimpan.": "Audit evidence photo could not be saved.",
  "Isi setidaknya satu indikator yang dapat dinilai sebelum mempublikasikan audit.":
    "Assess at least one scorable indicator before publishing the audit.",
  "Audit sudah berubah status dan tidak dapat disimpan.": "The audit status has changed and it cannot be saved.",
  "Audit gagal disimpan. Periksa kembali data dan coba lagi.": "The audit could not be saved. Check the data and try again.",

  // Super admin
  "ID gedung tidak valid.": "Invalid building ID.",
  "Nama gedung minimal 2 karakter": "Building name must be at least 2 characters",
  "Nama gedung maksimal 150 karakter": "Building name must be at most 150 characters",
  "Jenis gedung tidak valid": "Invalid building type",
  "Wilayah/lantai minimal 2 karakter": "Area/floors must be at least 2 characters",
  "Wilayah/lantai maksimal 150 karakter": "Area/floors must be at most 150 characters",
  "Alamat minimal 5 karakter": "Address must be at least 5 characters",
  "Alamat maksimal 2000 karakter": "Address must be at most 2000 characters",
  "Data gedung kampus berhasil disimpan.": "Campus building saved.",
  "Gedung kampus tidak ditemukan.": "Campus building not found.",
  "Gedung kampus diaktifkan.": "Campus building activated.",
  "Gedung kampus dinonaktifkan.": "Campus building deactivated.",
  "Gedung tidak dapat dihapus karena sudah memiliki audit, laporan, atau simpanan. Nonaktifkan gedung untuk menyembunyikannya dari direktori.":
    "This building cannot be deleted because it has audits, reports, or bookmarks. Deactivate it to hide it from the directory.",
  "Gedung tidak dapat dihapus karena sedang digunakan oleh data lain.": "This building cannot be deleted because other data uses it.",
  "Gedung kampus berhasil dihapus.": "Campus building deleted.",
  "Daftar zona berubah. Muat ulang halaman dan coba lagi.": "The zone list has changed. Reload the page and try again.",
  "Nama zona minimal 2 karakter": "Zone name must be at least 2 characters",
  "Nama zona maksimal 100 karakter": "Zone name must be at most 100 characters",
  "Deskripsi maksimal 2000 karakter": "Description must be at most 2000 characters",
  "Bobot harus lebih dari 0": "Weight must be greater than 0",
  "Bobot maksimal 100": "Weight must be at most 100",
  "Tahap zona harus 2–4": "Zone stage must be 2–4",
  "Isi seluruh data zona baru dengan bobot dan tahap yang valid.": "Fill in all new zone details with a valid weight and stage.",
  "Zona yang sudah dipakai indikator atau laporan tidak dapat dihapus.": "Zones used by indicators or reports cannot be deleted.",
  "Perubahan zona gagal disimpan.": "Zone changes could not be saved.",
  "Zona dan bobot audit berhasil diperbarui.": "Audit zones and weights updated.",
  "Pilih zona yang valid": "Choose a valid zone",
  "Nama indikator minimal 2 karakter": "Indicator name must be at least 2 characters",
  "Nama indikator maksimal 150 karakter": "Indicator name must be at most 150 characters",
  "Zona audit tidak ditemukan.": "Audit zone not found.",
  "Indikator tidak ditemukan.": "Indicator not found.",
  "Indikator checklist berhasil disimpan.": "Checklist indicator saved.",
  "ID indikator tidak valid.": "Invalid indicator ID.",
  "Indikator tidak dapat dihapus karena sudah digunakan dalam audit. Nonaktifkan indikator untuk menghentikan pemakaian baru.":
    "This indicator cannot be deleted because audits use it. Deactivate it to stop new use.",
  "Indikator tidak dapat dihapus.": "The indicator cannot be deleted.",
  "Indikator berhasil dihapus.": "Indicator deleted.",
  "Permintaan status auditor tidak valid.": "Invalid auditor status request.",
  "Akun auditor tidak ditemukan atau statusnya sudah berubah.": "Auditor account not found or its status has already changed.",
  "Akun auditor disetujui.": "Auditor account approved.",
  "Akun auditor ditolak.": "Auditor account rejected.",
  "Permintaan moderasi tidak valid.": "Invalid moderation request.",
  "Laporan tidak ditemukan.": "Report not found.",
  "Laporan diarsipkan.": "Report archived.",
  "Laporan dipulihkan ke status menunggu.": "Report restored to pending.",
};

const COMPLIANCE_ID_TO_EN = Object.fromEntries(
  Object.entries(COMPLIANCE_LABEL).map(([key, label]) => [label, COMPLIANCE_LABEL_EN[key as keyof typeof COMPLIANCE_LABEL]]),
);
const REPORT_STATUS_ID_TO_EN = Object.fromEntries(
  Object.entries(REPORT_STATUS_LABEL).map(([key, label]) => [label, REPORT_STATUS_LABEL_EN[key] ?? label]),
);

// Pesan dinamis (berisi angka/label) dicocokkan dengan pola.
const PATTERNS_EN: [RegExp, (...groups: string[]) => string][] = [
  [/^Draft audit tersimpan\. Skor sementara ([\d.]+) \((.+)\)\.$/, (score, label) => `Audit draft saved. Provisional score ${score} (${COMPLIANCE_ID_TO_EN[label] ?? label}).`],
  [/^Status laporan berhasil diubah menjadi (.+)\.$/, (label) => `Report status changed to ${REPORT_STATUS_ID_TO_EN[label] ?? label}.`],
  [/^Total bobot semua zona harus 100%\. Total saat ini ([\d.]+)%\.$/, (total) => `Total zone weight must be 100%. Current total: ${total}%.`],
];

export function localizeMessage(text: string, language: UiLanguage) {
  if (language === "id") return text;
  const exact = MESSAGES_EN[text];
  if (exact) return exact;
  for (const [pattern, build] of PATTERNS_EN) {
    const match = text.match(pattern);
    if (match) return build(...match.slice(1));
  }
  return text;
}

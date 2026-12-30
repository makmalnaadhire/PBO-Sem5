import type { Metadata } from "next";
import Link from "next/link";
import { InfoHeading, InfoPage } from "@/components/info-page";

export const metadata: Metadata = {
  title: "Bantuan",
  description:
    "Jawaban tentang melapor, skor, akun, dan pengaturan tampilan di EduTrax.",
};

const GROUPS = [
  {
    id: "melapor",
    title: "Melapor",
    items: [
      {
        question: "Apakah harus punya akun untuk melapor?",
        answer:
          "Ya. Melihat direktori dan skor tidak perlu akun, tetapi melapor, mendukung laporan, dan menyimpan institusi perlu akun pengguna.",
      },
      {
        question: "Foto seperti apa yang bisa dikirim?",
        answer:
          "Kirim 1 sampai 5 foto berformat JPG, PNG, atau WebP, masing-masing paling besar 5 MB. Foto hanya bisa dilihat Anda, auditor yang ditugaskan, dan admin.",
      },
      {
        question: "Apakah nama saya terlihat orang lain?",
        answer:
          "Tidak. Halaman publik tidak menampilkan nama atau email pelapor.",
      },
      {
        question: "Bisakah laporan diubah atau dihapus?",
        answer:
          "Belum bisa. Periksa kembali isi laporan sebelum mengirimnya.",
      },
      {
        question: "Mengapa saya tidak bisa mendukung sebuah laporan?",
        answer:
          "Dukungan ditutup setelah laporan mendapat auditor. Anda juga tidak bisa mendukung laporan milik sendiri.",
      },
    ],
  },
  {
    id: "skor",
    title: "Skor",
    items: [
      {
        question: "Mengapa sebuah institusi belum punya skor?",
        answer:
          "Skor baru tampil setelah audit selesai dan penerbitannya dikonfirmasi. Skor yang masih dikerjakan tidak ditampilkan.",
      },
      {
        question: "Mengapa skornya hanya 49 padahal fasilitas lainnya bagus?",
        answer:
          "Ramp dan pintu masuk utama adalah syarat kritis. Jika salah satunya bernilai di bawah 30, skor akhir dibatasi paling tinggi 49. Alasannya tertulis di halaman institusi.",
      },
      {
        question: "Apakah banyak dukungan membuat skor naik?",
        answer:
          "Tidak. Dukungan hanya memengaruhi urutan penanganan laporan.",
      },
    ],
  },
  {
    id: "akun-tampilan",
    title: "Akun dan tampilan",
    items: [
      {
        question: "Mengapa akun auditor saya belum bisa menerima tugas?",
        answer:
          "Pendaftaran auditor diperiksa admin dulu. Tugas baru bisa diberikan setelah status akun Anda aktif.",
      },
      {
        question: "Bagaimana cara memperbesar teks atau mematikan animasi?",
        answer:
          "Tekan tombol bergambar orang di bagian atas halaman. Di sana ada pilihan tema, animasi, ukuran teks, jarak teks, dan garis bawah tautan. Pilihan tersimpan di perangkat Anda.",
      },
    ],
  },
];

export default function BantuanPage() {
  return (
    <InfoPage
      title="Bantuan"
      lead="Jawaban singkat tentang melapor, membaca skor, dan mengatur tampilan EduTrax."
    >
      {GROUPS.map((group) => (
        <section
          key={group.id}
          aria-labelledby={group.id}
          className="grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)]"
        >
          <InfoHeading id={group.id}>{group.title}</InfoHeading>
          <div className="border-t-2 border-text">
            {group.items.map((item) => (
              <details key={item.question} className="faq-item">
                <summary>
                  <span>{item.question}</span>
                  <svg
                    aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      <div className="flex flex-wrap gap-3">
        <Link href="/cara-kerja" className="btn-primary">
          Pelajari cara kerja
        </Link>
        <Link href="/tentang" className="btn-secondary">
          Tentang EduTrax
        </Link>
      </div>
    </InfoPage>
  );
}

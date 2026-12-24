"use client";

import Link from "next/link";
import { SessionGate } from "@/components/session-gate";
import { UserLayout } from "@/components/user-layout";
import type { AccountStatus } from "@/lib/types";

const ACCOUNT_STATUS_LABEL: Record<AccountStatus, string> = {
  active: "Aktif",
  pending: "Menunggu verifikasi",
  rejected: "Ditolak",
};

const WORKSPACE_ITEMS = [
  {
    href: "/lapor",
    title: "Lapor kendala",
    description:
      "Kirim laporan kendala aksesibilitas pada institusi atau fasilitas publik di Kota Balikpapan lengkap dengan foto bukti.",
  },
  {
    href: "/laporan-saya",
    title: "Laporan saya",
    description:
      "Pantau status terkini, alasan penolakan atau moderasi, bukti foto, dan riwayat perjalanan laporan yang Anda kirim.",
  },
  {
    href: "/bookmark",
    title: "Bookmark",
    description:
      "Lihat institusi yang Anda simpan untuk dipantau kembali, beserta skor terbaru yang sudah terbit.",
  },
];

export function AccountView() {
  return (
    <SessionGate allow="user">
      {(session) => (
        <UserLayout
          active="ringkasan"
          kicker="Area pengguna"
          title={`Halo, ${session.user.fullName}`}
          description="Laporkan kendala aksesibilitas di institusi dan fasilitas publik Kota Balikpapan, pantau status laporan yang Anda kirim, dan kelola institusi yang Anda simpan."
          email={session.user.email}
        >
          <section aria-labelledby="detail-akun">
            <h2 id="detail-akun" className="font-serif text-2xl">
              Detail akun
            </h2>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                <dt className="font-semibold">Nama lengkap</dt>
                <dd className="break-words">{session.user.fullName}</dd>
              </div>
              <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                <dt className="font-semibold">Email</dt>
                <dd className="break-words">{session.user.email}</dd>
              </div>
              <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                <dt className="font-semibold">Peran</dt>
                <dd>Pengguna</dd>
              </div>
              <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                <dt className="font-semibold">Status akun</dt>
                <dd>{ACCOUNT_STATUS_LABEL[session.user.status]}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="ruang-kerja" className="mt-10">
            <h2 id="ruang-kerja" className="font-serif text-2xl">
              Ruang kerja
            </h2>
            <ol className="mt-4 divide-y divide-line border-y border-line">
              {WORKSPACE_ITEMS.map((item, index) => (
                <li
                  key={item.href}
                  className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4"
                >
                  <span
                    aria-hidden="true"
                    className="font-serif text-2xl leading-none text-accent tabular-nums"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-serif text-xl">
                      <Link
                        href={item.href}
                        className="link-inline inline-flex min-h-11 items-center"
                      >
                        {item.title}
                      </Link>
                    </h3>
                    <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </UserLayout>
      )}
    </SessionGate>
  );
}

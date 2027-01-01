"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { SessionGate } from "@/components/session-gate";
import { StatusBadge } from "@/components/status-badge";
import { UserLayout } from "@/components/user-layout";
import { ApiError } from "@/lib/api";
import { fetchBookmarks } from "@/lib/bookmarks";
import { formatDate, formatScore } from "@/lib/format";
import { REPORT_STATUS_MEANING } from "@/lib/report-status";
import { fetchUserReports } from "@/lib/reports";
import type {
  AuthUser,
  BookmarkItem,
  ReportStatus,
  UserReportListItem,
} from "@/lib/types";

const PREVIEW_LIMIT = 3;

const FINISHED_STATUSES: ReportStatus[] = ["published", "rejected", "archived"];

export function AccountView() {
  return (
    <SessionGate allow="user">
      {(session) => (
        <UserLayout
          active="ringkasan"
          kicker="Akun"
          title={`Halo, ${session.user.fullName}`}
          description="Menemukan tempat yang sulit diakses? Kirim laporan beserta foto buktinya."
        >
          <Link href="/lapor" className="btn-primary">
            Laporkan kendala
          </Link>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-14">
            <RecentReports />
            <div className="min-w-0 space-y-10">
              <SavedInstitutions />
              <Profile user={session.user} />
            </div>
          </div>
        </UserLayout>
      )}
    </SessionGate>
  );
}

function RecentReports() {
  const { data: reports, error, retry } = useLoad(
    fetchUserReports,
    "Laporan gagal dimuat. Periksa koneksi lalu coba lagi.",
  );

  return (
    <Section id="laporan-terbaru" title="Laporan terbaru">
      {error && <LoadError message={error} onRetry={retry} />}
      {!error && !reports && <Loading>Memuat laporan Anda...</Loading>}
      {reports && reports.length === 0 && (
        <p className="mt-3 max-w-prose text-muted">
          Anda belum mengirim laporan. Setelah laporan pertama terkirim,
          perkembangannya tampil di sini.
        </p>
      )}
      {reports && reports.length > 0 && (
        <>
          <p className="mt-2 text-muted">{summarizeReports(reports)}</p>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {reports.slice(0, PREVIEW_LIMIT).map((report) => (
              <li key={report.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <h3 className="min-w-0 text-lg break-words">
                    <Link
                      href={`/laporan-saya/${report.id}`}
                      className="link-inline"
                    >
                      {report.institution.name}
                    </Link>
                  </h3>
                  <StatusBadge status={report.status} />
                </div>
                <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                  {REPORT_STATUS_MEANING[report.status]} Diperbarui{" "}
                  {formatDate(report.updatedAt)}.
                </p>
              </li>
            ))}
          </ul>
          {reports.length > PREVIEW_LIMIT && (
            <Link href="/laporan-saya" className="link-inline mt-2">
              Lihat semua {reports.length} laporan
            </Link>
          )}
        </>
      )}
    </Section>
  );
}

function SavedInstitutions() {
  const { data: bookmarks, error, retry } = useLoad<BookmarkItem[]>(
    fetchBookmarks,
    "Bookmark gagal dimuat. Periksa koneksi lalu coba lagi.",
  );

  return (
    <Section id="bookmark-anda" title="Bookmark">
      {error && <LoadError message={error} onRetry={retry} />}
      {!error && !bookmarks && <Loading>Memuat bookmark...</Loading>}
      {bookmarks && bookmarks.length === 0 && (
        <>
          <p className="mt-3 text-muted">
            Simpan institusi dari direktori untuk memantau skornya di sini.
          </p>
          <Link href="/" className="link-inline">
            Buka direktori
          </Link>
        </>
      )}
      {bookmarks && bookmarks.length > 0 && (
        <>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {bookmarks.slice(0, PREVIEW_LIMIT).map((item) => (
              <li key={item.institutionId} className="py-3">
                {item.isAvailable ? (
                  <Link
                    href={`/institusi/${item.institution.slug}`}
                    className="link-inline break-words"
                  >
                    {item.institution.name}
                  </Link>
                ) : (
                  <p className="font-semibold break-words">
                    {item.institution.name}
                  </p>
                )}
                <p className="text-sm leading-6 text-muted">
                  {describeBookmark(item)}
                </p>
              </li>
            ))}
          </ul>
          {bookmarks.length > PREVIEW_LIMIT && (
            <Link href="/bookmark" className="link-inline mt-2">
              Lihat semua {bookmarks.length} bookmark
            </Link>
          )}
        </>
      )}
    </Section>
  );
}

function Profile({ user }: { user: AuthUser }) {
  return (
    <Section id="profil" title="Profil">
      <dl className="mt-3 space-y-3">
        <div>
          <dt className="text-sm text-muted">Nama</dt>
          <dd className="break-words">{user.fullName}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Email</dt>
          <dd className="break-words">{user.email}</dd>
        </div>
      </dl>
    </Section>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <h2 id={id} className="text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Loading({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="mt-3 text-muted">
      {children}
    </p>
  );
}

function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mt-4 space-y-3">
      <p className="alert alert-error" role="alert">
        {message}
      </p>
      <button
        type="button"
        className="btn-secondary btn-small"
        onClick={onRetry}
      >
        Coba lagi
      </button>
    </div>
  );
}

function summarizeReports(reports: UserReportListItem[]): string {
  const count = (status: ReportStatus) =>
    reports.filter((report) => report.status === status).length;
  const inProgress = reports.filter(
    (report) => !FINISHED_STATUSES.includes(report.status),
  ).length;
  const parts = [
    [inProgress, "sedang diproses"],
    [count("published"), "sudah terbit"],
    [count("rejected"), "ditolak"],
    [count("archived"), "diarsipkan"],
  ] as const;
  const detail = parts
    .filter(([total]) => total > 0)
    .map(([total, label]) => `${total} ${label}`)
    .join(", ");
  return `${reports.length} laporan: ${detail}.`;
}

function describeBookmark(item: BookmarkItem): string {
  if (!item.isAvailable) {
    return "Sudah tidak tampil di direktori";
  }
  return item.institution.latestScore === null
    ? "Belum ada skor"
    : `Skor ${formatScore(item.institution.latestScore)}`;
}

function useLoad<T>(load: () => Promise<T>, fallbackMessage: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((result) => {
        if (!cancelled) {
          setData(result);
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(
            caught instanceof ApiError ? caught.message : fallbackMessage,
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [load, fallbackMessage, attempt]);

  function retry() {
    setError(null);
    setAttempt((value) => value + 1);
  }

  return { data, error, retry };
}

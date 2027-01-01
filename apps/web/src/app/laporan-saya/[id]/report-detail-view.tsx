"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SessionGate } from "@/components/session-gate";
import { StatusBadge } from "@/components/status-badge";
import { UserLayout } from "@/components/user-layout";
import { ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { fetchUserReport } from "@/lib/reports";
import { reportStatusLabel } from "@/lib/report-status";
import type { UserReportDetail } from "@/lib/types";

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })} KB`;
  }
  return `${bytes} B`;
}

export function ReportDetailView({ reportId }: { reportId: string }) {
  return (
    <SessionGate allow="user">
      {() => (
        <UserLayout
          title="Detail laporan"
          description="Lihat status terkini, lokasi, bukti foto, dan riwayat perjalanan laporan yang Anda kirim. Catatan internal moderator tetap tidak ditampilkan."
          back={
            <Link href="/laporan-saya" className="link-inline">
              Kembali ke Laporan saya
            </Link>
          }
        >
          <ReportDetailContent reportId={reportId} />
        </UserLayout>
      )}
    </SessionGate>
  );
}

function ReportDetailContent({ reportId }: { reportId: string }) {
  const [report, setReport] = useState<UserReportDetail | null>(null);
  const [state, setState] = useState<
    "loading" | "error" | "not-found" | "ready"
  >("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchUserReport(reportId)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setReport(data.report);
        setState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (
          error instanceof ApiError &&
          (error.status === 400 || error.status === 403 || error.status === 404)
        ) {
          setState("not-found");
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Detail laporan gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [reportId, attempt]);

  if (state === "loading") {
    return (
      <p role="status" className="mt-5 text-muted">
        Memuat detail laporan...
      </p>
    );
  }

  if (state === "not-found") {
    return (
      <div className="mt-5 max-w-prose space-y-3">
        <p className="alert alert-error" role="alert">
          Laporan tidak ditemukan atau tidak dapat diakses dari akun ini.
        </p>
        <p className="text-sm leading-6 text-muted">
          Periksa kembali tautan laporan. Halaman ini hanya menampilkan laporan
          yang Anda kirim sendiri.
        </p>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mt-5 space-y-4">
        <p className="alert alert-error" role="alert">
          {errorMessage}
        </p>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setErrorMessage("");
            setReport(null);
            setState("loading");
            setAttempt((value) => value + 1);
          }}
        >
          Coba lagi
        </button>
      </div>
    );
  }

  if (state === "ready" && report) {
    const createdLabel = formatDateTime(report.createdAt);
    const updatedLabel = formatDateTime(report.updatedAt);
    const archivedLabel = formatDateTime(report.archivedAt);
    const rejectionReason = report.rejectionReason?.trim() ?? "";
    const moderationReason = report.moderationReason?.trim() ?? "";
    const showModeration =
      report.status === "archived" || moderationReason !== "";
    const institutionHref =
      report.institutionUrl || `/institusi/${report.institution.slug}`;
    const officialReportHref =
      report.status === "published" ? report.officialReportUrl : null;

    return (
      <div className="mt-6">
        <article aria-labelledby="report-title">
          <StatusBadge status={report.status} />
          <h2
            id="report-title"
            className="mt-3 max-w-[40ch] text-[clamp(1.75rem,4vw,2.125rem)] leading-[1.15] font-extrabold tracking-[-0.02em] break-words text-balance"
          >
            {report.description}
          </h2>
          <p className="mt-2.5 break-words text-muted">
            {report.institution.name}
            {report.locationDetail ? `, ${report.locationDetail}` : ""}
          </p>
          <p className="mt-4 font-bold">
            {report.upvoteCount} dukungan{" "}
            <span className="font-normal text-muted">dari warga lain</span>
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={institutionHref} className="btn-secondary">
              Lihat profil institusi
            </Link>
            {officialReportHref && (
              <Link href={officialReportHref} className="btn-primary">
                Lihat laporan resmi
              </Link>
            )}
          </div>
        </article>

        {rejectionReason !== "" && (
          <section aria-labelledby="alasan-penolakan" className="mt-8">
            <div className="alert alert-error">
              <h2
                id="alasan-penolakan"
                className="text-lg leading-snug font-extrabold"
              >
                Alasan penolakan
              </h2>
              <p className="mt-1 max-w-prose whitespace-pre-line break-words">
                {rejectionReason}
              </p>
            </div>
          </section>
        )}

        {showModeration && (
          <section aria-labelledby="alasan-moderasi" className="mt-8">
            <div className="surface-panel p-5">
              <h2
                id="alasan-moderasi"
                className="text-lg leading-snug font-extrabold"
              >
                Alasan moderasi
              </h2>
              <p className="mt-1 max-w-prose whitespace-pre-line break-words">
                {moderationReason !== ""
                  ? moderationReason
                  : "Tidak ada catatan alasan moderasi untuk laporan ini."}
              </p>
            </div>
          </section>
        )}

        <div className="mt-9 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-14">
          <section aria-labelledby="riwayat-status" className="min-w-0">
            <h2
              id="riwayat-status"
              className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em]"
            >
              Perjalanan laporan
            </h2>
            {report.timeline.length === 0 ? (
              <p className="mt-3 max-w-prose text-muted">
                Belum ada riwayat status yang tercatat untuk laporan ini.
              </p>
            ) : (
              <ol className="timeline mt-5">
                {report.timeline.map((entry, index) => {
                  const dateLabel = formatDateTime(entry.createdAt);
                  const reason = entry.reason?.trim() ?? "";
                  const isLast = index === report.timeline.length - 1;

                  return (
                    <li
                      key={entry.id}
                      className={`relative grid grid-cols-[40px_minmax(0,1fr)] gap-3.5 ${
                        isLast ? "" : "pb-7"
                      }`}
                    >
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className="timeline-line absolute top-10 bottom-0 left-[19px] w-0.5 bg-primary"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="relative z-10 grid h-10 w-10 place-items-center rounded-full border-2 border-primary bg-bg text-primary"
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={entry.toStatus} />
                          {dateLabel && (
                            <span className="text-sm text-muted">
                              {dateLabel} WITA
                            </span>
                          )}
                        </div>
                        {entry.fromStatus && (
                          <p className="mt-1.5 text-sm leading-6 text-muted">
                            Perubahan dari {reportStatusLabel(entry.fromStatus)}{" "}
                            menjadi {reportStatusLabel(entry.toStatus)}.
                          </p>
                        )}
                        {reason !== "" && (
                          <p className="mt-1.5 max-w-prose leading-7 break-words whitespace-pre-line">
                            Alasan: {reason}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <div className="min-w-0">
            <section aria-labelledby="bukti-foto">
              <h2
                id="bukti-foto"
                className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em]"
              >
                Foto Anda
              </h2>
              {report.media.length === 0 ? (
                <p className="mt-3 max-w-prose text-muted">
                  Laporan ini tidak memiliki foto bukti yang dapat ditampilkan.
                </p>
              ) : (
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  {report.media.map((media, index) => (
                    <figure key={media.id} className="min-w-0">
                      <img
                        src={media.url}
                        alt={`Foto bukti ${index + 1}: ${media.originalName}`}
                        width={640}
                        height={480}
                        loading="lazy"
                        decoding="async"
                        className="block aspect-[4/3] w-full rounded-lg border border-line bg-track object-contain"
                      />
                      <figcaption className="mt-2 text-sm leading-6 text-muted">
                        <p className="break-all font-medium text-text">
                          {media.originalName}
                        </p>
                        <p>{formatFileSize(media.sizeBytes)}</p>
                        <a
                          href={media.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-inline mt-1 inline-flex min-h-11 items-center"
                          aria-label={`Buka foto ${index + 1} (${media.originalName}) di tab baru`}
                        >
                          Buka foto
                        </a>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="ringkasan-laporan" className="mt-10">
              <h2
                id="ringkasan-laporan"
                className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em]"
              >
                Detail laporan
              </h2>
              <dl className="mt-4 divide-y divide-line border-y border-line">
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Lokasi detail</dt>
                  <dd className="max-w-prose break-words whitespace-pre-line">
                    {report.locationDetail}
                  </dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Institusi</dt>
                  <dd className="break-words">{report.institution.name}</dd>
                </div>
                {createdLabel && (
                  <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <dt className="font-semibold">Dikirim</dt>
                    <dd>{createdLabel} WITA</dd>
                  </div>
                )}
                {updatedLabel && (
                  <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <dt className="font-semibold">Diperbarui</dt>
                    <dd>{updatedLabel} WITA</dd>
                  </div>
                )}
                {archivedLabel && (
                  <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <dt className="font-semibold">Diarsipkan</dt>
                    <dd>{archivedLabel} WITA</dd>
                  </div>
                )}
              </dl>
            </section>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

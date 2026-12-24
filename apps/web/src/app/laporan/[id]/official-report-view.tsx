"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ScoreTape } from "@/components/ScoreTape";
import { StatusBadge } from "@/components/status-badge";
import { ApiError } from "@/lib/api";
import { fetchPublishedReport } from "@/lib/directory";
import { formatDateTime } from "@/lib/format";
import { formatScoreValue, scoreCategory } from "@/lib/score";
import type {
  PublishedReportResponse,
  PublishedScoreItem,
} from "@/lib/types";

type ViewState = "loading" | "error" | "not-found" | "ready";

interface ZoneGroup {
  zoneName: string;
  items: PublishedScoreItem[];
}

function groupByZone(items: PublishedScoreItem[]): ZoneGroup[] {
  const groups = new Map<string, ZoneGroup>();
  for (const item of items) {
    let group = groups.get(item.zoneName);
    if (!group) {
      group = { zoneName: item.zoneName, items: [] };
      groups.set(item.zoneName, group);
    }
    group.items.push(item);
  }
  return Array.from(groups.values());
}

function formatWita(value: string): string {
  const formatted = formatDateTime(value);
  return formatted ? `${formatted} WITA` : "Tanggal tidak tersedia";
}

export function OfficialReportView({ reportId }: { reportId: string }) {
  const [viewState, setViewState] = useState<ViewState>("loading");
  const [report, setReport] = useState<
    PublishedReportResponse["report"] | null
  >(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetchPublishedReport(reportId)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setReport(data.report);
        setViewState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (
          error instanceof ApiError &&
          (error.status === 404 || error.status === 400)
        ) {
          setViewState("not-found");
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Laporan resmi gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setViewState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [reportId, attempt]);

  function retry() {
    setErrorMessage("");
    setReport(null);
    setViewState("loading");
    setAttempt((value) => value + 1);
  }

  if (viewState === "loading") {
    return (
      <div className="space-y-4">
        <p role="status" className="text-muted">
          Memuat laporan resmi...
        </p>
        <Link href="/" className="btn-secondary btn-small">
          Kembali ke direktori
        </Link>
      </div>
    );
  }

  if (viewState === "not-found") {
    return (
      <div className="space-y-4">
        <p className="alert alert-error" role="alert">
          Laporan resmi tidak ditemukan atau belum dipublikasikan.
        </p>
        <p className="max-w-prose text-sm leading-6 text-muted">
          Halaman ini hanya menampilkan laporan yang sudah terbit. Periksa
          kembali tautan atau buka direktori untuk melihat institusi lain.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="btn-primary">
            Kembali ke direktori
          </Link>
          <button type="button" className="btn-secondary" onClick={retry}>
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  if (viewState === "error" || !report) {
    return (
      <div className="space-y-4">
        <p className="alert alert-error" role="alert">
          {errorMessage ||
            "Laporan resmi gagal dimuat. Periksa koneksi lalu coba lagi."}
        </p>
        <p className="max-w-prose text-sm leading-6 text-muted">
          Laporan resmi belum dapat ditampilkan. Periksa koneksi lalu muat
          ulang atau kembali ke direktori.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-secondary" onClick={retry}>
            Coba lagi
          </button>
          <Link href="/" className="btn-secondary">
            Kembali ke direktori
          </Link>
        </div>
      </div>
    );
  }

  const zoneGroups = groupByZone(report.score.items);
  const created = formatWita(report.createdAt);
  const updated = formatWita(report.updatedAt);
  const category = scoreCategory(report.score.totalScore);

  return (
    <div>
      <nav aria-label="Tautan kembali" className="flex flex-wrap gap-3">
        <Link href="/" className="btn-secondary btn-small">
          Kembali ke direktori
        </Link>
        <Link
          href={`/institusi/${report.institution.slug}`}
          className="btn-secondary btn-small"
        >
          Kembali ke institusi
        </Link>
      </nav>

      <header className="mt-6 border-b border-line pb-6">
        <p className="kicker">Laporan resmi aksesibilitas</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="max-w-4xl text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] font-extrabold tracking-[-0.03em] break-words text-balance">
            {report.institution.name}
          </h1>
          <StatusBadge status={report.status} />
        </div>
        <p className="mt-3 max-w-2xl break-words text-muted">
          {report.institution.address}, {report.institution.city}
        </p>
      </header>

      <section
        aria-labelledby="ringkasan-laporan"
        className="mt-8 border-t border-line pt-8"
      >
        <h2
          id="ringkasan-laporan"
          className="text-2xl font-extrabold tracking-[-0.02em]"
        >
          Ringkasan laporan
        </h2>
        <p className="mt-4 max-w-prose break-words text-lg leading-8">
          {report.description}
        </p>
        <p className="mt-2 max-w-prose break-words text-muted">
          Lokasi: {report.locationDetail || "Lokasi belum dirinci."}
        </p>

        <dl className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted">Tanggal laporan</dt>
            <dd className="mt-0.5 font-semibold">
              {created ?? "Tanggal tidak tersedia"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Pembaruan terakhir</dt>
            <dd className="mt-0.5 font-semibold">
              {updated ?? "Tanggal tidak tersedia"}
            </dd>
          </div>
        </dl>
      </section>

      <section
        aria-labelledby="skor-publikasi"
        className="mt-10 border-t border-line pt-8"
      >
        <h2
          id="skor-publikasi"
          className="text-2xl font-extrabold tracking-[-0.02em]"
        >
          Skor aksesibilitas
        </h2>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted">Skor total</p>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-[clamp(3.25rem,7vw,4.5rem)] leading-none font-extrabold tracking-[-0.04em] tabular-nums">
                {formatScoreValue(report.score.totalScore)}
              </span>
              <span className="text-xl font-semibold text-muted">/ 100</span>
            </div>
            <p className="mt-2 text-lg font-bold">
              Kategori {category.label}
            </p>
          </div>
          <dl className="space-y-1 text-sm text-muted">
            <div className="flex flex-wrap gap-x-2">
              <dt>Dipublikasikan</dt>
              <dd>{formatWita(report.score.publishedAt)}</dd>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <dt>Versi template</dt>
              <dd>{report.score.templateVersionNumber}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-5">
          <ScoreTape score={report.score.totalScore} height={36} />
        </div>

        {zoneGroups.length === 0 ? (
          <p className="mt-5 max-w-prose text-muted">
            Belum ada rincian zona pada laporan ini.
          </p>
        ) : (
          <div className="mt-6 space-y-8">
            {zoneGroups.map((group, zoneIndex) => (
              <section
                key={`${group.zoneName}-${zoneIndex}`}
                aria-labelledby={`zona-laporan-${zoneIndex}`}
              >
                <h3
                  id={`zona-laporan-${zoneIndex}`}
                  className="text-xl font-extrabold tracking-[-0.02em]"
                >
                  {group.zoneName}
                </h3>
                <ol className="mt-3 divide-y divide-line border-y border-line">
                  {group.items.map((item, itemIndex) => {
                    const finding = item.finding?.trim();
                    return (
                      <li
                        key={`${item.indicatorId}-${itemIndex}`}
                        className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4"
                      >
                        <span
                          aria-hidden="true"
                          className="text-xl leading-none font-extrabold text-primary tabular-nums"
                        >
                          {String(itemIndex + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                            <p className="min-w-0 break-words font-semibold">
                              {item.indicatorName}
                            </p>
                            <p className="shrink-0 text-sm text-muted tabular-nums">
                              Skor {formatScoreValue(item.score)} · Bobot{" "}
                              {formatScoreValue(item.weight)}
                            </p>
                          </div>
                          {finding && (
                            <div className="mt-2">
                              <p className="text-sm font-semibold">Temuan</p>
                              <p className="mt-0.5 max-w-prose break-words text-sm leading-6 text-muted">
                                {finding}
                              </p>
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

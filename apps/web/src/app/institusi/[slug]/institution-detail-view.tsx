"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { MetallicPaint } from "@/components/MetallicPaint";
import { ScoreOdometer } from "@/components/score-odometer";
import { ScoreTape } from "@/components/ScoreTape";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StatusBadge } from "@/components/status-badge";
import { ApiError } from "@/lib/api";
import {
  fetchInstitutionDetail,
  toggleReportUpvote,
} from "@/lib/directory";
import { formatDate } from "@/lib/format";
import { toggleInstitutionBookmark } from "@/lib/institutions";
import {
  SCORE_CATEGORIES,
  formatScoreValue,
  scoreCategory,
} from "@/lib/score";
import type { InstitutionDetailResponse } from "@/lib/types";

type ViewState = "loading" | "error" | "not-found" | "ready";

function StatePage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="konten" className="flex-1">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-10 sm:px-6 sm:py-12">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function InstitutionDetailView({ slug }: { slug: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [viewState, setViewState] = useState<ViewState>("loading");
  const [detail, setDetail] = useState<InstitutionDetailResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [bookmarkError, setBookmarkError] = useState<string | null>(null);
  const [upvoteBusyId, setUpvoteBusyId] = useState<string | null>(null);
  const [upvoteError, setUpvoteError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchInstitutionDetail(slug)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setDetail(data);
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
            : "Detail institusi gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setViewState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [slug, attempt]);

  function retry() {
    setErrorMessage("");
    setViewState("loading");
    setAttempt((value) => value + 1);
  }

  async function handleBookmark() {
    if (!detail) {
      return;
    }
    const viewer = detail.viewer;
    if (!viewer.authenticated) {
      router.push(`/masuk?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (viewer.role !== "user") {
      return;
    }

    setBookmarkBusy(true);
    setBookmarkError(null);
    try {
      const response = await toggleInstitutionBookmark(detail.institution.id);
      setDetail((previous) =>
        previous
          ? {
              ...previous,
              viewer: {
                ...previous.viewer,
                bookmarked: response.bookmarked,
              },
            }
          : previous,
      );
    } catch (error: unknown) {
      setBookmarkError(
        error instanceof ApiError
          ? error.message
          : "Bookmark gagal disimpan. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setBookmarkBusy(false);
    }
  }

  async function handleUpvote(reportId: string) {
    if (!detail) {
      return;
    }
    const viewer = detail.viewer;
    if (!viewer.authenticated) {
      router.push(`/masuk?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (viewer.role !== "user") {
      return;
    }

    setUpvoteBusyId(reportId);
    setUpvoteError(null);
    try {
      const response = await toggleReportUpvote(reportId);
      setDetail((previous) => {
        if (!previous) {
          return previous;
        }
        return {
          ...previous,
          reports: previous.reports.map((report) =>
            report.id === reportId
              ? {
                  ...report,
                  viewerHasUpvoted: response.voted,
                  upvoteCount: response.upvoteCount,
                }
              : report,
          ),
        };
      });
    } catch (error: unknown) {
      setUpvoteError(
        error instanceof ApiError
          ? error.message
          : "Dukungan gagal dikirim. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setUpvoteBusyId(null);
    }
  }

  if (viewState === "loading") {
    return (
      <StatePage>
        <div className="space-y-4">
          <p role="status" className="text-muted">
            Memuat detail institusi...
          </p>
          <Link href="/" className="btn-secondary btn-small">
            Kembali ke direktori
          </Link>
        </div>
      </StatePage>
    );
  }

  if (viewState === "not-found") {
    return (
      <StatePage>
        <div className="space-y-4">
          <p className="alert alert-error" role="alert">
            Institusi tidak ditemukan atau sudah nonaktif.
          </p>
          <p className="max-w-prose text-sm leading-6 text-muted">
            Tautan mungkin sudah berubah atau institusi dinonaktifkan dari
            direktori publik. Periksa kembali alamat atau cari institusi lain
            di direktori.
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
      </StatePage>
    );
  }

  if (viewState === "error" || !detail) {
    return (
      <StatePage>
        <div className="space-y-4">
          <p className="alert alert-error" role="alert">
            {errorMessage ||
              "Detail institusi gagal dimuat. Periksa koneksi lalu coba lagi."}
          </p>
          <p className="max-w-prose text-sm leading-6 text-muted">
            Data institusi belum dapat ditampilkan. Periksa koneksi lalu muat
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
      </StatePage>
    );
  }

  const { institution, latestScore, reports, viewer } = detail;
  const isUser = viewer.authenticated && viewer.role === "user";
  const isGuest = !viewer.authenticated;
  const isNonUser = viewer.authenticated && viewer.role !== "user";
  const category = latestScore
    ? scoreCategory(latestScore.totalScore)
    : null;
  const publishedDate = latestScore
    ? formatDate(latestScore.publishedAt)
    : null;

  return (
    <div className="flex min-h-screen flex-col">
      <div className="paint-surface paint-surface--tall paint-surface--detail">
        <MetallicPaint variant="tall" />
        <SiteHeader embedded />

        <div className="mx-auto w-full max-w-[1120px] px-5 pt-8 pb-10 sm:px-6 sm:pb-12">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
            <div className="min-w-0 flex-[1_1_480px]">
              <h1 className="max-w-[24ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.08] font-extrabold tracking-[-0.03em] break-words text-balance text-on-paint">
                {institution.name}
              </h1>
              <p className="mt-3.5 text-[1.0625rem] break-words text-on-paint-muted">
                {institution.address}, {institution.city}
              </p>

              <div className="mt-7 flex flex-wrap items-start gap-3">
                {isUser && (
                  <Link
                    href={`/lapor?institusi=${institution.id}`}
                    className="btn-primary btn-report min-h-12 px-5"
                  >
                    Laporkan kendala
                  </Link>
                )}
                {isGuest && (
                  <Link
                    href={`/masuk?next=${encodeURIComponent(
                      `/lapor?institusi=${institution.id}`,
                    )}`}
                    className="btn-primary btn-report min-h-12 px-5"
                  >
                    Laporkan kendala
                  </Link>
                )}

                {isUser && (
                  <button
                    type="button"
                    className="on-paint-control min-h-12 px-5"
                    aria-pressed={viewer.bookmarked}
                    disabled={bookmarkBusy}
                    onClick={handleBookmark}
                  >
                    {bookmarkBusy
                      ? "Menyimpan..."
                      : viewer.bookmarked
                        ? "Tersimpan di bookmark"
                        : "Simpan institusi"}
                  </button>
                )}
                {isGuest && (
                  <button
                    type="button"
                    className="on-paint-control min-h-12 px-5"
                    onClick={handleBookmark}
                  >
                    Simpan institusi
                  </button>
                )}
              </div>
            </div>

            <div className="flex max-w-full min-w-0 flex-none flex-col items-start sm:items-end">
              {latestScore && category ? (
                <>
                  <div className="flex items-baseline gap-5">
                    <span className="score-odometer-frame text-[clamp(6.5rem,13vw,10.5rem)] leading-[0.82] font-extrabold tracking-[-0.06em] tabular-nums text-on-paint">
                      <span className="sr-only">Skor total </span>
                      <ScoreOdometer score={latestScore.totalScore} />
                    </span>
                    <span className="text-[1.625rem] font-semibold text-on-paint-muted">
                      / 100
                    </span>
                  </div>
                  <p className="mt-6 text-[1.375rem] font-bold text-on-paint">
                    Aksesibilitas {category.label.toLowerCase()}
                  </p>
                  {latestScore.capReason && (
                    <p className="mt-2 max-w-[min(36ch,calc(100vw-2.5rem))] text-[0.9375rem] leading-6 font-semibold break-words text-on-paint-muted sm:text-right">
                      {latestScore.capReason}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div
                    aria-hidden="true"
                    className="h-[112px] w-[180px] rounded-lg border-2 border-dashed border-on-paint"
                  />
                  <p className="mt-4 text-[1.375rem] font-bold text-on-paint">
                    Belum diaudit
                  </p>
                </>
              )}
            </div>
          </div>

          {latestScore && category && (
            <div className="mt-10">
              <ScoreTape
                score={latestScore.totalScore}
                height={60}
                onPaint
                animated
              />
              <div className="score-scale">
                {SCORE_CATEGORIES.map((item) => {
                  const active = item.key === category.key;
                  return (
                    <div
                      key={item.key}
                      className={`border-t-4 pt-2 text-sm leading-snug ${
                        active
                          ? "border-score text-on-paint"
                          : "border-transparent text-on-paint-muted"
                      }`}
                    >
                      <strong
                        className={`block ${
                          active ? "font-extrabold" : "font-semibold"
                        }`}
                      >
                        {item.label}
                      </strong>
                      <span>{item.range}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <main id="konten" className="flex-1">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-10 sm:px-6 sm:py-12">
          <Link href="/" className="link-inline">
            Kembali ke direktori
          </Link>

          {bookmarkError && (
            <p className="alert alert-error mt-4" role="alert">
              {bookmarkError}
            </p>
          )}

          {isGuest && (
            <p className="mt-3 max-w-prose text-sm leading-6 text-muted">
              Masuk atau daftar akun pengguna untuk menyimpan institusi,
              melapor, dan memberi dukungan. Setelah masuk, Anda kembali ke
              halaman ini.
            </p>
          )}
          {isNonUser && (
            <p className="mt-3 max-w-prose text-sm leading-6 text-muted">
              Bookmark, lapor, dan upvote hanya tersedia untuk akun pengguna
              terdaftar.
            </p>
          )}

          {institution.description.trim() && (
            <p className="mt-5 max-w-[75ch] leading-7 text-muted">
              {institution.description}
            </p>
          )}

          <div className="mt-10 flex flex-wrap gap-x-12 gap-y-12">
            <section
              aria-labelledby="rincian-zona"
              className="min-w-0 flex-[1.35_1_480px]"
            >
              <h2
                id="rincian-zona"
                className="text-[1.625rem] leading-tight font-extrabold tracking-[-0.02em]"
              >
                Rincian per zona
              </h2>
              {latestScore ? (
                <>
                  <p className="mt-2 text-muted">
                    {publishedDate
                      ? `Terbit ${publishedDate}`
                      : "Tanggal terbit tidak tersedia"}
                    {" · "}Versi template {latestScore.templateVersionNumber}
                  </p>
                  {latestScore.zones.length === 0 ? (
                    <div className="surface-panel mt-6 p-5">
                      <p className="font-semibold">
                        Rincian zona belum tersedia pada snapshot ini.
                      </p>
                      <p className="mt-1 text-sm leading-6 text-muted">
                        Skor total tetap ditampilkan di atas. Rincian indikator
                        akan tersedia pada publikasi audit berikutnya.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6 border-t-2 border-text">
                      {latestScore.zones.map((zone, zoneIndex) => {
                        const zoneScore = formatScoreValue(zone.score);
                        const barWidth = `${Math.min(100, Math.max(0, zone.score))}%`;
                        return (
                          <section
                            key={`${zone.zoneName}-${zoneIndex}`}
                            aria-labelledby={`skor-zona-${zoneIndex}`}
                            className="border-b border-line py-5"
                          >
                            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-1">
                              <h3
                                id={`skor-zona-${zoneIndex}`}
                                className="text-[1.125rem] font-bold break-words"
                              >
                                {zone.zoneName}
                              </h3>
                              <span className="text-[1.75rem] leading-none font-extrabold tabular-nums">
                                {zoneScore}
                              </span>
                              <p className="col-span-2 text-[0.9375rem] text-muted">
                                Skor zona {zoneScore} dari 100
                              </p>
                            </div>
                            <div
                              aria-hidden="true"
                              className="mt-3 h-2.5 overflow-hidden rounded-sm bg-track"
                            >
                              <div
                                className="h-full bg-primary"
                                style={{ width: barWidth }}
                              />
                            </div>

                            {zone.indicators.length > 0 ? (
                              <ul className="mt-3 space-y-1.5">
                                {zone.indicators.map(
                                  (indicator, indicatorIndex) => (
                                    <li
                                      key={`${indicator.indicatorName}-${indicatorIndex}`}
                                      className="grid gap-x-4 gap-y-0.5 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline"
                                    >
                                      <span className="min-w-0 break-words">
                                        {indicator.indicatorName}
                                      </span>
                                      <span className="text-muted tabular-nums sm:text-right">
                                        Skor{" "}
                                        {formatScoreValue(indicator.score)} ·
                                        Bobot{" "}
                                        {formatScoreValue(indicator.weight)}
                                      </span>
                                    </li>
                                  ),
                                )}
                              </ul>
                            ) : (
                              <p className="mt-2 text-sm text-muted">
                                Belum ada indikator pada zona ini.
                              </p>
                            )}
                          </section>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div className="surface-panel mt-6 p-5">
                  <p className="font-semibold">Belum diaudit.</p>
                  <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                    Skor aksesibilitas akan tampil setelah audit selesai dan
                    laporannya dipublikasikan. Skor yang masih berjalan tidak
                    ditampilkan di halaman publik.
                  </p>
                </div>
              )}
            </section>

            <section
              id="laporan"
              aria-labelledby="laporan-warga"
              className="min-w-0 flex-[1_1_340px]"
            >
              <h2
                id="laporan-warga"
                className="text-[1.625rem] leading-tight font-extrabold tracking-[-0.02em]"
              >
                Laporan warga
              </h2>
              <p className="mt-2 text-muted">
                Tanpa identitas pelapor dan foto bukti.
              </p>

              {upvoteError && (
                <p className="alert alert-error mt-4" role="alert">
                  {upvoteError}
                </p>
              )}

              {reports.length === 0 ? (
                <div className="surface-panel mt-6 p-5">
                  <p className="font-semibold">
                    Belum ada laporan komunitas untuk institusi ini.
                  </p>
                  <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                    Laporan warga akan tampil di sini setelah dikirim. Anda
                    dapat melaporkan kendala lebih dulu melalui tombol lapor di
                    atas.
                  </p>
                </div>
              ) : (
                <div className="mt-6 flex flex-col gap-4">
                  {reports.map((report) => {
                    const createdDate = formatDate(report.createdAt);
                    const isUpvoteBusy = upvoteBusyId === report.id;
                    const isOwnReport = isUser && report.viewerIsReporter;
                    const isUpvoteClosed = report.status !== "submitted";
                    const locationLabel =
                      report.locationDetail || "Lokasi belum dirinci.";

                    return (
                      <article
                        key={report.id}
                        aria-labelledby={`laporan-${report.id}-deskripsi`}
                        className="surface-panel p-5"
                      >
                        <StatusBadge status={report.status} />
                        <h3
                          id={`laporan-${report.id}-deskripsi`}
                          className="mt-3 text-[1.0625rem] leading-snug font-bold break-words"
                        >
                          {report.description}
                        </h3>
                        <p className="mt-1.5 text-[0.9375rem] break-words text-muted">
                          {locationLabel}
                          {createdDate
                            ? ` · ${createdDate}`
                            : " · Tanggal laporan tidak tersedia"}
                        </p>
                        <p className="mt-1 text-[0.9375rem] text-muted tabular-nums">
                          {report.upvoteCount} dukungan
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          {(isUser || isGuest) && isUpvoteClosed && (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                className="btn-secondary btn-small"
                                aria-describedby={`laporan-${report.id}-ditutup`}
                                disabled
                              >
                                Dukung laporan
                              </button>
                              <span
                                id={`laporan-${report.id}-ditutup`}
                                className="text-sm text-muted"
                              >
                                Dukungan sudah ditutup
                              </span>
                            </div>
                          )}
                          {isUser && !isUpvoteClosed && isOwnReport && (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                className="btn-secondary btn-small"
                                aria-describedby={`laporan-${report.id}-milik-sendiri`}
                                disabled
                              >
                                Dukung laporan
                              </button>
                              <span
                                id={`laporan-${report.id}-milik-sendiri`}
                                className="text-sm text-muted"
                              >
                                Laporan milik Anda tidak dapat didukung.
                              </span>
                            </div>
                          )}
                          {isUser && !isUpvoteClosed && !isOwnReport && (
                            <button
                              type="button"
                              className="btn-secondary btn-small"
                              aria-pressed={report.viewerHasUpvoted}
                              aria-describedby={`laporan-${report.id}-deskripsi`}
                              disabled={upvoteBusyId !== null}
                              onClick={() => handleUpvote(report.id)}
                            >
                              {isUpvoteBusy
                                ? "Mengirim dukungan..."
                                : report.viewerHasUpvoted
                                  ? "Batalkan dukungan"
                                  : "Dukung laporan"}
                            </button>
                          )}
                          {isGuest && !isUpvoteClosed && (
                            <button
                              type="button"
                              className="btn-secondary btn-small"
                              aria-describedby={`laporan-${report.id}-deskripsi`}
                              onClick={() =>
                                router.push(
                                  `/masuk?next=${encodeURIComponent(pathname)}`,
                                )
                              }
                            >
                              Dukung laporan
                            </button>
                          )}
                          {report.officialReportUrl && (
                            <Link
                              href={report.officialReportUrl}
                              aria-label={`Baca laporan resmi: ${report.description}`}
                              className="btn-secondary btn-small"
                            >
                              Baca laporan resmi
                            </Link>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

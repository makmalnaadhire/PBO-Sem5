"use client";

import Link from "next/link";
import {
  useEffect,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { HeroScene } from "@/components/hero-scene";
import { ScoreOdometer } from "@/components/score-odometer";
import { ScoreTape } from "@/components/ScoreTape";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ApiError } from "@/lib/api";
import { fetchDirectory } from "@/lib/directory";
import { formatDate } from "@/lib/format";
import { scoreCategory } from "@/lib/score";
import { areaLabelForUser, homeForUser } from "@/lib/session";
import type { DirectoryInstitutionSummary } from "@/lib/types";
import { useCurrentUser } from "@/lib/use-current-user";

type LoadState = "loading" | "error" | "ready";

function DirectorySkeleton() {
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="h-6 w-56 max-w-[70%] rounded-md bg-track" />
      </div>
      <div className="border-t-2 border-text">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="flex flex-wrap items-center gap-x-8 gap-y-4 border-b border-line py-6"
          >
            <div className="h-[3.75rem] w-[10rem] flex-none rounded-md bg-track" />
            <div className="min-w-0 flex-[1_1_260px]">
              <div className="h-11 w-2/3 rounded-md bg-track" />
              <div className="mt-1 h-[23px] w-1/2 rounded-md bg-track" />
            </div>
            <div className="min-w-0 flex-[1.3_1_300px]">
              <div className="h-[26px] w-full rounded-[5px] bg-track" />
              <div className="mt-2 flex justify-between gap-4">
                <div className="h-[23px] w-20 rounded-md bg-track" />
                <div className="h-[23px] w-28 rounded-md bg-track" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const [inputValue, setInputValue] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [institutions, setInstitutions] = useState<
    DirectoryInstitutionSummary[] | null
  >(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const session = useCurrentUser();
  const currentUser = session.user;

  useEffect(() => {
    let cancelled = false;

    fetchDirectory(appliedKeyword)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setInstitutions(data);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Direktori institusi gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setLoadState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [appliedKeyword, attempt]);

  const hasKeyword = appliedKeyword !== "" || inputValue.trim() !== "";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const keyword = inputValue.trim();
    setLoadState("loading");
    setErrorMessage("");
    setInputValue(keyword);
    setAppliedKeyword(keyword);
    setAttempt((value) => value + 1);
  }

  function handleReset() {
    setLoadState("loading");
    setErrorMessage("");
    setInputValue("");
    setAppliedKeyword("");
    setAttempt((value) => value + 1);
  }

  function handleRetry() {
    setLoadState("loading");
    setErrorMessage("");
    setAttempt((value) => value + 1);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="paint-surface">
        <HeroScene />
        <SiteHeader embedded />
        <div className="mx-auto w-full max-w-[1120px] px-5 pt-8 pb-12 sm:px-6 sm:pt-10 lg:pr-[384px] lg:pb-[4.5rem] enter-stagger">
          <h1
            id="home-title"
            className="max-w-[17ch] text-[clamp(2.125rem,5vw,3.75rem)] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance text-on-paint"
          >
            Cek aksesibilitas fasilitas publik di Balikpapan
          </h1>

          <form
            role="search"
            aria-label="Cari institusi"
            onSubmit={handleSubmit}
            className="mt-8 max-w-[640px]"
          >
            <label
              htmlFor="directory-search"
              className="mb-2 block font-semibold text-on-paint"
            >
              Cari institusi
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="directory-search"
                type="search"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                className="hero-search-input min-h-14 w-full rounded-lg bg-surface px-[18px] text-[1.125rem] text-text placeholder:text-muted"
                placeholder="Nama atau lokasi"
                autoComplete="off"
              />
              <button
                type="submit"
                className="on-paint-control min-h-14 px-6"
              >
                Cari
              </button>
            </div>
          </form>

          {currentUser ? (
            <p className="mt-4 max-w-[640px] text-sm leading-6 text-on-paint-muted">
              Anda sudah masuk.{" "}
              <Link
                href={homeForUser(currentUser)}
                className="inline-flex min-h-11 items-center font-semibold text-on-paint underline decoration-1 underline-offset-4 hover:text-on-paint hover:decoration-score"
              >
                Buka {areaLabelForUser(currentUser)}
              </Link>
            </p>
          ) : (
            <p className="mt-2 max-w-[640px] text-sm leading-6 text-on-paint-muted">
              Belum punya akun?{" "}
              <Link
                href="/daftar"
                className="inline-flex min-h-11 items-center font-semibold text-on-paint underline decoration-1 underline-offset-4 hover:text-on-paint hover:decoration-score"
              >
                Daftar akun pengguna
              </Link>{" "}
              atau{" "}
              <Link
                href="/daftar-auditor"
                className="inline-flex min-h-11 items-center font-semibold text-on-paint underline decoration-1 underline-offset-4 hover:text-on-paint hover:decoration-score"
              >
                daftar sebagai auditor
              </Link>
              .
            </p>
          )}
        </div>
      </div>

      <main id="konten" className="flex-1">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-10 sm:px-6 sm:py-12">
          <section aria-labelledby="direktori-title">
            <h2 id="direktori-title" className="sr-only">
              Direktori institusi
            </h2>

            <div
              aria-busy={loadState === "loading"}
              className={
                loadState === "error" ? undefined : "directory-handoff"
              }
            >
              <p role="status" className="sr-only">
                {loadState === "loading"
                  ? `Memuat direktori institusi${
                      appliedKeyword
                        ? ` untuk kata kunci “${appliedKeyword}”`
                        : ""
                    }...`
                  : ""}
              </p>

              {(loadState === "loading" || loadState === "ready") && (
                <div
                  aria-hidden="true"
                  className={`directory-skeleton-layer${
                    loadState === "ready" ? " is-handoff" : ""
                  }`}
                >
                  <DirectorySkeleton />
                </div>
              )}

              {loadState === "error" && (
                <div className="space-y-4">
                  <p className="alert alert-error" role="alert">
                    {errorMessage ||
                      "Direktori institusi gagal dimuat. Periksa koneksi lalu coba lagi."}
                  </p>
                  <p className="max-w-prose text-sm leading-6 text-muted">
                    Daftar institusi belum dapat ditampilkan. Periksa koneksi
                    lalu muat ulang.
                  </p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleRetry}
                  >
                    Coba lagi
                  </button>
                </div>
              )}

              {loadState === "ready" &&
                institutions && (
                <div className="directory-content-layer">
                {institutions.length === 0 ? (
                  appliedKeyword ? (
                    <div className="surface-panel p-6">
                      <p className="font-semibold">
                        Tidak ada institusi aktif yang cocok dengan kata kunci
                        “{appliedKeyword}”.
                      </p>
                      <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                        Coba kata kunci lain atau hapus pencarian untuk melihat
                        semua institusi aktif di Kota Balikpapan.
                      </p>
                      <button
                        type="button"
                        className="btn-secondary btn-small mt-4"
                        onClick={handleReset}
                      >
                        Hapus pencarian
                      </button>
                    </div>
                  ) : (
                    <div className="surface-panel p-6">
                      <p className="font-semibold">
                        Belum ada institusi aktif di direktori.
                      </p>
                      <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                        Data institusi Kota Balikpapan belum tersedia. Muat
                        ulang untuk memeriksa kembali.
                      </p>
                      <button
                        type="button"
                        className="btn-secondary btn-small mt-4"
                        onClick={handleRetry}
                      >
                        Muat ulang
                      </button>
                    </div>
                  )
                ) : (
                  <>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <p role="status" className="font-bold">
                        Menampilkan {institutions.length} institusi aktif
                        {appliedKeyword
                          ? ` untuk kata kunci “${appliedKeyword}”`
                          : ""}
                        .
                      </p>
                      {hasKeyword && (
                        <button
                          type="button"
                          className="btn-secondary btn-small"
                          onClick={handleReset}
                        >
                          Hapus pencarian
                        </button>
                      )}
                    </div>

                    <ol
                      aria-label="Daftar institusi aktif"
                      className="border-t-2 border-text"
                    >
                      {institutions.map((institution, index) => {
                        const category =
                          institution.latestScore !== null
                            ? scoreCategory(institution.latestScore)
                            : null;
                        const publishedDate = formatDate(
                          institution.publishedAt,
                        );

                        return (
                          <li
                            key={institution.id}
                            className="directory-row flex flex-wrap items-center gap-x-8 gap-y-4 border-b border-line py-6"
                            style={
                              {
                                "--row": Math.min(index, 7),
                              } as CSSProperties
                            }
                          >
                            {institution.latestScore !== null ? (
                              <span
                                className="score-odometer-frame w-[10rem] flex-none text-[3.75rem] leading-none font-extrabold tracking-[-0.05em] tabular-nums"
                              >
                                <span className="sr-only">Skor </span>
                                <ScoreOdometer
                                  score={institution.latestScore}
                                />
                                <span className="sr-only"> dari 100</span>
                              </span>
                            ) : (
                              <span
                                aria-hidden="true"
                                className="h-[3.75rem] w-[10rem] flex-none rounded-md border-2 border-dashed border-input-line"
                              />
                            )}

                            <div className="min-w-0 flex-[1_1_260px]">
                              <h3 className="text-xl leading-snug font-bold">
                                <Link
                                  href={`/institusi/${institution.slug}`}
                                  className="inline-flex min-h-11 items-center text-text no-underline underline-offset-4 hover:underline"
                                >
                                  {institution.name}
                                </Link>
                              </h3>
                              <p className="mt-1 text-[0.9375rem] break-words text-muted">
                                {institution.address}, {institution.city}
                              </p>
                            </div>

                            <div className="min-w-0 flex-[1.3_1_300px]">
                              {institution.latestScore !== null && category ? (
                                <>
                                  <ScoreTape
                                    score={institution.latestScore}
                                    height={26}
                                    animated
                                  />
                                  <div className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[0.9375rem]">
                                    <strong>{category.label}</strong>
                                    <span className="text-muted">
                                      {publishedDate
                                        ? `Terbit ${publishedDate}`
                                        : "Tanggal terbit tidak tersedia"}
                                    </span>
                                  </div>
                                </>
                              ) : (
                                <p>
                                  <strong>Belum diaudit.</strong>{" "}
                                  <Link
                                    href={`/lapor?institusi=${institution.id}`}
                                    className="font-semibold underline underline-offset-4"
                                  >
                                    Laporkan kendala di sini
                                  </Link>
                                </p>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </>
                )}
                </div>
                )}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

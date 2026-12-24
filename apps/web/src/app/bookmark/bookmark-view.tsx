"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SessionGate } from "@/components/session-gate";
import { StatePill } from "@/components/state-pill";
import { UserLayout } from "@/components/user-layout";
import { ApiError } from "@/lib/api";
import { formatDateTime, formatScore } from "@/lib/format";
import { fetchBookmarks } from "@/lib/bookmarks";
import { toggleInstitutionBookmark } from "@/lib/institutions";
import type { BookmarkItem } from "@/lib/types";

const PRIVACY_NOTE =
  "Bookmark bersifat privat. Hanya akun Anda yang dapat melihat daftar ini, dan bookmark tidak memengaruhi skor institusi maupun upvote laporan.";

export function BookmarkView() {
  return (
    <SessionGate allow="user">
      {(session) => (
        <UserLayout
          active="bookmark"
          kicker="Institusi yang dipantau"
          title="Bookmark institusi"
          description="Institusi dan fasilitas publik yang Anda simpan untuk dipantau kembali, lengkap dengan skor terbaru yang sudah terbit. Daftar bookmark bersifat privat dan hanya terlihat oleh akun Anda."
          email={session.user.email}
        >
          <BookmarkContent />
        </UserLayout>
      )}
    </SessionGate>
  );
}

function BookmarkContent() {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[] | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchBookmarks()
      .then((data) => {
        if (cancelled) {
          return;
        }
        setBookmarks(data);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Daftar bookmark gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  async function handleRemove(item: BookmarkItem) {
    setRemovingId(item.institutionId);
    setFailedId(null);
    setRemoveError("");
    setNotice(null);
    try {
      const result = await toggleInstitutionBookmark(item.institutionId);
      if (result.bookmarked) {
        setFailedId(item.institutionId);
        setRemoveError(
          "Bookmark masih tersimpan di server. Tekan Hapus bookmark sekali lagi untuk mencoba lagi.",
        );
        return;
      }
      setBookmarks((current) =>
        current
          ? current.filter(
              (bookmark) => bookmark.institutionId !== item.institutionId,
            )
          : current,
      );
      setNotice(`Bookmark ${item.institution.name} sudah dihapus.`);
    } catch (error: unknown) {
      setFailedId(item.institutionId);
      setRemoveError(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <>
      {notice && (
        <p className="alert alert-success mb-5" role="status">
          {notice}
        </p>
      )}

      {loadState === "loading" && (
        <p role="status" className="text-muted">
          Memuat daftar bookmark...
        </p>
      )}

      {loadState === "error" && (
        <div className="space-y-4">
          <p className="alert alert-error" role="alert">
            {errorMessage}
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setErrorMessage("");
              setLoadState("loading");
              setAttempt((value) => value + 1);
            }}
          >
            Coba lagi
          </button>
        </div>
      )}

      {loadState === "ready" && bookmarks && bookmarks.length === 0 && (
        <div className="surface-panel max-w-prose p-5">
          <p className="font-semibold">Belum ada institusi yang Anda simpan.</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            Buka direktori institusi Kota Balikpapan lalu simpan institusi yang
            ingin Anda pantau. Bookmark hanya terlihat oleh akun Anda.
          </p>
          <Link href="/" className="btn-primary mt-4">
            Buka direktori institusi
          </Link>
        </div>
      )}

      {loadState === "ready" && bookmarks && bookmarks.length > 0 && (
        <div>
          <p className="text-sm text-muted">
            Menampilkan {bookmarks.length} bookmark.
          </p>
          <ol
            aria-label="Daftar institusi yang Anda simpan"
            className="mt-4 divide-y divide-line border-y border-line"
          >
            {bookmarks.map((item, index) => {
              const scoreLabel =
                item.institution.latestScore !== null
                  ? `Skor terbaru ${formatScore(item.institution.latestScore)}`
                  : "Belum ada skor terbit";
              const publishedLabel = formatDateTime(
                item.institution.publishedAt,
              );
              const isRemoving = removingId === item.institutionId;
              const hasError = failedId === item.institutionId;
              const errorId = `bookmark-error-${item.institutionId}`;
              return (
                <li
                  key={item.institutionId}
                  className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4"
                >
                  <span
                    aria-hidden="true"
                    className="font-serif text-2xl leading-none text-accent tabular-nums"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        {item.isAvailable ? (
                          <h2 className="font-serif text-xl break-words">
                            <Link
                              href={`/institusi/${item.institution.slug}`}
                              className="link-inline inline-flex min-h-11 items-center"
                            >
                              {item.institution.name}
                            </Link>
                          </h2>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-serif text-xl break-words">
                              {item.institution.name}
                            </h2>
                            <StatePill tone="archived">
                              Tidak tersedia
                            </StatePill>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn-secondary btn-small"
                        onClick={() => handleRemove(item)}
                        disabled={removingId !== null}
                        aria-label={`Hapus bookmark ${item.institution.name}`}
                        aria-describedby={hasError ? errorId : undefined}
                      >
                        {isRemoving ? "Menghapus..." : "Hapus bookmark"}
                      </button>
                    </div>

                    <p className="mt-1 max-w-prose break-words text-sm leading-6 text-muted">
                      {item.institution.address}, {item.institution.city}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm leading-6">
                      <span>{scoreLabel}</span>
                      {item.institution.latestScore !== null &&
                        publishedLabel && (
                          <span className="text-muted">
                            Terbit {publishedLabel} WITA
                          </span>
                        )}
                    </div>

                    {!item.isAvailable && (
                      <p className="mt-2 max-w-prose text-sm leading-6 text-muted">
                        Institusi ini sudah dinonaktifkan dan tidak tampil di
                        direktori publik. Anda tetap dapat menghapus bookmark
                        ini dari daftar.
                      </p>
                    )}

                    {hasError && removeError !== "" && (
                      <p
                        id={errorId}
                        className="field-error"
                        role="alert"
                      >
                        {removeError}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-5 max-w-prose text-sm leading-6 text-muted">
            {PRIVACY_NOTE}
          </p>
        </div>
      )}
    </>
  );
}

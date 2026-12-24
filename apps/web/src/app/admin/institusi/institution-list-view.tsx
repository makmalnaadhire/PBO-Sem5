"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { SessionGate } from "@/components/session-gate";
import { StatePill } from "@/components/state-pill";
import { ApiError } from "@/lib/api";
import {
  fetchAdminInstitutions,
  updateInstitution,
} from "@/lib/institutions";
import type { InstitutionAdmin } from "@/lib/types";

const NOTICE_BY_RESULT: Record<string, string> = {
  ditambah: "Institusi berhasil ditambahkan.",
  diperbarui: "Perubahan institusi tersimpan.",
};

export function InstitutionListView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [institutions, setInstitutions] = useState<InstitutionAdmin[] | null>(
    null,
  );
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const queryNotice =
    NOTICE_BY_RESULT[searchParams.get("hasil") ?? ""] ?? null;
  const visibleNotice = queryNotice ?? actionNotice;

  useEffect(() => {
    let cancelled = false;
    fetchAdminInstitutions()
      .then((items) => {
        if (cancelled) {
          return;
        }
        setInstitutions(items);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Daftar institusi gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  async function handleToggle(institution: InstitutionAdmin) {
    setActionError(null);
    setBusyId(institution.id);
    try {
      const updated = await updateInstitution(institution.id, {
        isActive: !institution.isActive,
      });
      setInstitutions((current) =>
        current
          ? current.map((item) =>
              item.id === updated.id ? updated : item,
            )
          : current,
      );
      setActionNotice(
        updated.isActive
          ? `${updated.name} diaktifkan kembali.`
          : `${updated.name} dinonaktifkan dan tidak tampil di pilihan publik.`,
      );
      router.replace("/admin/institusi", { scroll: false });
    } catch (error: unknown) {
      setActionError(
        error instanceof ApiError
          ? error.message
          : "Status institusi gagal diubah. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setBusyId(null);
    }
  }

  const query = search.trim().toLowerCase();
  const filtered = (institutions ?? []).filter((institution) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" ? institution.isActive : !institution.isActive);
    if (!matchesStatus) {
      return false;
    }
    if (!query) {
      return true;
    }
    return [institution.name, institution.city, institution.slug].some(
      (value) => value.toLowerCase().includes(query),
    );
  });

  return (
    <SessionGate allow="admin">
      {(session) => (
        <AdminLayout
          active="institusi"
          kicker="Master institusi Kota Balikpapan"
          title="Kelola institusi"
          description="Tambah, ubah, dan nonaktifkan institusi serta fasilitas publik di Kota Balikpapan. Institusi nonaktif tidak tampil di pilihan publik, tetapi data historisnya tetap tersimpan."
          email={session.user.email}
        >
          {visibleNotice && (
            <p className="alert alert-success mb-5" role="status">
              {visibleNotice}
            </p>
          )}
          {actionError && (
            <p className="alert alert-error mb-5" role="alert">
              {actionError}
            </p>
          )}

          {loadState === "loading" && (
            <p role="status" className="text-muted">
              Memuat daftar institusi...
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

          {loadState === "ready" && institutions && (
            <div className="space-y-6">
              <div>
                <Link
                  href="/admin/institusi/baru"
                  className="btn-primary"
                  onClick={() => setActionNotice(null)}
                >
                  Tambah institusi
                </Link>
              </div>

              {institutions.length === 0 ? (
                <div className="surface-panel p-5">
                  <p className="font-semibold">Belum ada institusi.</p>
                  <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                    Tambahkan institusi atau fasilitas publik Kota Balikpapan
                    agar tersedia di pilihan publik dan pengajuan auditor.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-end">
                    <div>
                      <label
                        htmlFor="institution-search"
                        className="field-label"
                      >
                        Cari institusi
                      </label>
                      <input
                        id="institution-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="input-control"
                        placeholder="Nama, kota, atau slug"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="institution-status-filter"
                        className="field-label"
                      >
                        Status
                      </label>
                      <select
                        id="institution-status-filter"
                        value={statusFilter}
                        onChange={(event) =>
                          setStatusFilter(
                            event.target.value as
                              | "all"
                              | "active"
                              | "inactive",
                          )
                        }
                        className="input-control"
                      >
                        <option value="all">Semua status</option>
                        <option value="active">Aktif</option>
                        <option value="inactive">Nonaktif</option>
                      </select>
                    </div>
                  </div>

                  {filtered.length === 0 ? (
                    <div className="surface-panel p-5">
                      <p className="font-semibold">
                        Tidak ada institusi yang cocok dengan filter.
                      </p>
                      <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                        Ubah kata kunci atau status, atau hapus filter untuk
                        melihat semua institusi.
                      </p>
                      <button
                        type="button"
                        className="btn-secondary btn-small mt-4"
                        onClick={() => {
                          setSearch("");
                          setStatusFilter("all");
                        }}
                      >
                        Hapus filter
                      </button>
                    </div>
                  ) : (
                    <ul
                      aria-label="Daftar institusi"
                      className="divide-y divide-line border-y border-line"
                    >
                      {filtered.map((institution) => (
                        <li
                          key={institution.id}
                          className="grid gap-4 py-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-start"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="min-w-0 font-serif text-2xl leading-tight">
                                {institution.name}
                              </h2>
                              <StatePill
                                tone={
                                  institution.isActive ? "info" : "archived"
                                }
                              >
                                {institution.isActive ? "Aktif" : "Nonaktif"}
                              </StatePill>
                            </div>
                            <p className="mt-1 break-words text-sm text-muted">
                              {institution.city} ·{" "}
                              <span className="break-all">
                                {institution.slug}
                              </span>
                            </p>
                            <p className="mt-2 max-w-prose text-sm leading-6">
                              {institution.description}
                            </p>
                            <p className="mt-1 max-w-prose break-words text-sm text-muted">
                              {institution.address}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2 md:justify-end">
                            <Link
                              href={`/admin/institusi/${institution.id}`}
                              className="btn-secondary btn-small"
                              onClick={() => setActionNotice(null)}
                            >
                              Ubah
                            </Link>
                            <button
                              type="button"
                              className="btn-secondary btn-small"
                              onClick={() => handleToggle(institution)}
                              disabled={busyId !== null}
                            >
                              {busyId === institution.id
                                ? "Menyimpan..."
                                : institution.isActive
                                  ? "Nonaktifkan"
                                  : "Aktifkan"}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          )}
        </AdminLayout>
      )}
    </SessionGate>
  );
}

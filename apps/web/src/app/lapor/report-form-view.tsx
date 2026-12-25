"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Field, fieldDescribedBy } from "@/components/form-field";
import { LedgerList } from "@/components/ledger-list";
import { ProgressContent } from "@/components/progress-button";
import { SessionGate } from "@/components/session-gate";
import { SuccessCheckmark } from "@/components/success-checkmark";
import { UserLayout } from "@/components/user-layout";
import { ApiError } from "@/lib/api";
import { fetchActiveInstitutionOptions } from "@/lib/institutions";
import { createReport } from "@/lib/reports";
import { reportStatusLabel } from "@/lib/report-status";
import type {
  InstitutionOption,
  UserReportDetail,
} from "@/lib/types";
import { focusFirstInvalidField } from "@/lib/validation";

const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES: Record<string, true> = {
  "image/jpeg": true,
  "image/png": true,
  "image/webp": true,
};

const FIELD_IDS = {
  institution: "report-institution",
  description: "report-description",
  location: "report-location",
  photos: "report-photos",
} as const;

const FIELD_ORDER = [
  FIELD_IDS.institution,
  FIELD_IDS.description,
  FIELD_IDS.location,
  FIELD_IDS.photos,
];

const SERVER_FIELD_MAP: Record<string, string> = {
  institutionId: FIELD_IDS.institution,
  description: FIELD_IDS.description,
  locationDetail: FIELD_IDS.location,
  photos: FIELD_IDS.photos,
};

const INSTITUTION_HINT =
  "Wilayah laporan dikunci ke Kota Balikpapan. Pilih institusi aktif dari daftar.";
const DESCRIPTION_HINT =
  "Contoh: pegangan tangan di tangga lantai 2 lepas. 5 sampai 2000 karakter.";
const LOCATION_HINT =
  "Contoh: Lantai 2, dekat loket 3. Sebutkan lantai, ruang, atau patokan terdekat. 3 sampai 500 karakter.";
const PHOTO_HINT =
  "Contoh: foto tangga tanpa pegangan tangan. Wajib 1 sampai 5 foto. Format JPEG, PNG, atau WebP, maksimal 5 MB per foto.";

const REPORT_FLOW = [
  {
    title: "Admin menugaskan auditor",
    description:
      "Laporan dengan dukungan terbanyak didahulukan, lalu yang paling lama menunggu.",
  },
  {
    title: "Auditor meninjau bukti",
    description:
      "Foto dan lokasi diperiksa lebih dulu. Laporan dapat ditolak jika buktinya tidak sesuai.",
  },
  {
    title: "Audit empat tahap",
    description: "Auditor memeriksa gedung dan memberi nilai di setiap tahap.",
  },
  {
    title: "Skor terbit",
    description: "Skor tampil di halaman institusi dan dapat dilihat siapa saja.",
  },
];

interface OptionsState {
  status: "loading" | "error" | "ready";
  items: InstitutionOption[];
  message?: string;
}

function validateDescription(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Deskripsi kendala wajib diisi.";
  }
  if (trimmed.length < 5) {
    return "Deskripsi kendala minimal 5 karakter.";
  }
  if (trimmed.length > 2000) {
    return "Deskripsi kendala maksimal 2000 karakter.";
  }
  return null;
}

function validateLocationDetail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Lokasi kendala wajib diisi.";
  }
  if (trimmed.length < 3) {
    return "Lokasi kendala minimal 3 karakter.";
  }
  if (trimmed.length > 500) {
    return "Lokasi kendala maksimal 500 karakter.";
  }
  return null;
}

function hasImageSignature(bytes: Uint8Array): boolean {
  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (
    bytes.length >= pngSignature.length &&
    pngSignature.every((value, index) => bytes[index] === value)
  ) {
    return true;
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return true;
  }
  if (bytes.length >= 12) {
    const header = new TextDecoder("ascii").decode(bytes.slice(0, 12));
    if (header.startsWith("RIFF") && header.slice(8, 12) === "WEBP") {
      return true;
    }
  }
  return false;
}

async function validatePhotoFile(file: File): Promise<string | null> {
  if (file.size === 0) {
    return `Berkas foto ${file.name} kosong.`;
  }
  if (ALLOWED_PHOTO_TYPES[file.type] !== true) {
    return `Format foto ${file.name} harus JPEG, PNG, atau WebP.`;
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return `Ukuran foto ${file.name} melebihi 5 MB.`;
  }
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!hasImageSignature(head)) {
    return `Isi berkas ${file.name} bukan gambar JPEG, PNG, atau WebP yang valid.`;
  }
  return null;
}

function fileKey(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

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

export function ReportFormView({
  initialInstitutionId,
}: {
  initialInstitutionId: string;
}) {
  return (
    <SessionGate allow="user">
      {(session) => (
        <UserLayout
          active="lapor"
          kicker="Lapor kendala aksesibilitas"
          title="Laporkan kendala"
          description="Pilih institusi aktif di Kota Balikpapan, jelaskan kendala aksesibilitas yang Anda temui, dan unggah foto bukti. Laporan baru tercatat dengan status Terkirim."
          email={session.user.email}
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,640px)_minmax(0,1fr)] lg:gap-14">
            <div className="min-w-0">
              <ReportFormContent initialInstitutionId={initialInstitutionId} />
            </div>
            <aside
              aria-labelledby="alur-laporan-title"
              className="min-w-0 max-w-[640px]"
            >
              <h2
                id="alur-laporan-title"
                className="mb-4 text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em]"
              >
                Setelah laporan dikirim
              </h2>
              <LedgerList items={REPORT_FLOW} />
              <p className="mt-2 border-t border-line pt-4 text-sm leading-6 text-muted">
                Nama dan foto bukti Anda tidak tampil di halaman publik. Pantau
                perkembangannya di Laporan saya.
              </p>
            </aside>
          </div>
        </UserLayout>
      )}
    </SessionGate>
  );
}

function ReportFormContent({
  initialInstitutionId,
}: {
  initialInstitutionId: string;
}) {
  const [options, setOptions] = useState<OptionsState>({
    status: "loading",
    items: [],
  });
  const [optionsAttempt, setOptionsAttempt] = useState(0);

  const [institutionId, setInstitutionId] = useState("");
  const [description, setDescription] = useState("");
  const [locationDetail, setLocationDetail] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [inputKey, setInputKey] = useState(0);
  const [photoChecking, setPhotoChecking] = useState(false);
  const [photoPreviews, setPhotoPreviews] = useState<Record<string, string>>(
    {},
  );
  const previewsRef = useRef<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoButtonRef = useRef<HTMLButtonElement>(null);
  const shouldRefocusInputRef = useRef(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [createdReport, setCreatedReport] = useState<UserReportDetail | null>(
    null,
  );
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const pendingFocusRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetchActiveInstitutionOptions()
      .then((items) => {
        if (cancelled) {
          return;
        }
        setOptions({ status: "ready", items });
        const hasInitial =
          initialInstitutionId !== "" &&
          items.some((item) => item.id === initialInstitutionId);
        setInstitutionId(hasInitial ? initialInstitutionId : "");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setOptions({
          status: "error",
          items: [],
          message:
            error instanceof ApiError
              ? error.message
              : "Daftar institusi gagal dimuat. Periksa koneksi lalu coba lagi.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [optionsAttempt, initialInstitutionId]);

  useEffect(() => {
    if (!shouldRefocusInputRef.current) {
      return;
    }
    shouldRefocusInputRef.current = false;
    photoButtonRef.current?.focus();
  }, [inputKey]);

  useEffect(
    () => () => {
      for (const url of Object.values(previewsRef.current)) {
        URL.revokeObjectURL(url);
      }
      previewsRef.current = {};
    },
    [],
  );

  useEffect(() => {
    if (createdReport) {
      successHeadingRef.current?.focus();
    }
  }, [createdReport]);

  useEffect(() => {
    if (submitting || !pendingFocusRef.current) {
      return;
    }
    pendingFocusRef.current = false;
    focusFirstInvalidField(errors, FIELD_ORDER);
  }, [errors, submitting]);

  function validateField(fieldId: string): string | null {
    if (fieldId === FIELD_IDS.institution) {
      if (!institutionId) {
        return "Pilih institusi aktif dari daftar.";
      }
      if (!options.items.some((item) => item.id === institutionId)) {
        return "Institusi yang dipilih tidak tersedia. Pilih institusi aktif dari daftar.";
      }
      return null;
    }
    if (fieldId === FIELD_IDS.description) {
      return validateDescription(description);
    }
    if (fieldId === FIELD_IDS.location) {
      return validateLocationDetail(locationDetail);
    }
    if (fieldId === FIELD_IDS.photos && selectedFiles.length === 0) {
      return "Minimal satu foto bukti wajib diunggah.";
    }
    return null;
  }

  function handleFieldBlur(fieldId: string) {
    const message = validateField(fieldId);
    setErrors((current) => {
      if (message) {
        return current[fieldId] === message
          ? current
          : { ...current, [fieldId]: message };
      }
      if (!current[fieldId] || fieldId === FIELD_IDS.photos) {
        return current;
      }
      const next = { ...current };
      delete next[fieldId];
      return next;
    });
  }

  function clearError(fieldId: string) {
    setErrors((current) => {
      if (!current[fieldId]) {
        return current;
      }
      const updated = { ...current };
      delete updated[fieldId];
      return updated;
    });
  }

  function resetInputAfterChange() {
    shouldRefocusInputRef.current = true;
    setInputKey((value) => value + 1);
  }

  function applySelectedFiles(nextFiles: File[]) {
    const nextKeys = new Set(nextFiles.map(fileKey));
    const nextPreviews = { ...previewsRef.current };
    for (const key of Object.keys(nextPreviews)) {
      if (!nextKeys.has(key)) {
        URL.revokeObjectURL(nextPreviews[key]);
        delete nextPreviews[key];
      }
    }
    for (const file of nextFiles) {
      const key = fileKey(file);
      if (!nextPreviews[key]) {
        nextPreviews[key] = URL.createObjectURL(file);
      }
    }
    previewsRef.current = nextPreviews;
    setPhotoPreviews(nextPreviews);
    setSelectedFiles(nextFiles);
  }

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(event.target.files ?? []);
    resetInputAfterChange();
    if (incoming.length === 0) {
      return;
    }

    const knownKeys = new Set(selectedFiles.map(fileKey));
    const candidates = incoming.filter(
      (file) => !knownKeys.has(fileKey(file)),
    );
    if (candidates.length === 0) {
      return;
    }

    setPhotoChecking(true);
    try {
      const nextFiles = [...selectedFiles];
      const rejectedMessages: string[] = [];
      let addedCount = 0;

      for (const file of candidates) {
        if (nextFiles.length >= MAX_PHOTOS) {
          rejectedMessages.push(
            `Maksimal ${MAX_PHOTOS} foto bukti. Berkas ${file.name} tidak ditambahkan.`,
          );
          continue;
        }
        const photoError = await validatePhotoFile(file);
        if (photoError) {
          rejectedMessages.push(photoError);
          continue;
        }
        nextFiles.push(file);
        addedCount += 1;
      }

      if (addedCount > 0) {
        applySelectedFiles(nextFiles);
      }
      if (rejectedMessages.length > 0) {
        setErrors((current) => ({
          ...current,
          [FIELD_IDS.photos]: rejectedMessages.join(" "),
        }));
      } else if (addedCount > 0) {
        clearError(FIELD_IDS.photos);
      }
    } finally {
      setPhotoChecking(false);
    }
  }

  function removePhoto(index: number) {
    applySelectedFiles(selectedFiles.filter((_, item) => item !== index));
    clearError(FIELD_IDS.photos);
    resetInputAfterChange();
  }

  function resetForm() {
    setCreatedReport(null);
    setInstitutionId("");
    setDescription("");
    setLocationDetail("");
    applySelectedFiles([]);
    setErrors({});
    setFormError(null);
    shouldRefocusInputRef.current = false;
    setInputKey((value) => value + 1);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }
    submittingRef.current = true;
    setFormError(null);

    try {
      const nextErrors: Record<string, string> = {};

      if (!institutionId) {
        nextErrors[FIELD_IDS.institution] =
          "Pilih institusi aktif dari daftar.";
      } else if (!options.items.some((item) => item.id === institutionId)) {
        nextErrors[FIELD_IDS.institution] =
          "Institusi yang dipilih tidak tersedia. Pilih institusi aktif dari daftar.";
      }

      const descriptionError = validateDescription(description);
      if (descriptionError) {
        nextErrors[FIELD_IDS.description] = descriptionError;
      }

      const locationError = validateLocationDetail(locationDetail);
      if (locationError) {
        nextErrors[FIELD_IDS.location] = locationError;
      }

      let filesToUpload = selectedFiles;
      if (selectedFiles.length === 0) {
        nextErrors[FIELD_IDS.photos] =
          "Minimal satu foto bukti wajib diunggah.";
      } else {
        const validFiles: File[] = [];
        const photoErrors: string[] = [];
        for (const file of selectedFiles) {
          const photoError = await validatePhotoFile(file);
          if (photoError) {
            photoErrors.push(photoError);
          } else {
            validFiles.push(file);
          }
        }
        if (photoErrors.length > 0) {
          nextErrors[FIELD_IDS.photos] = photoErrors.join(" ");
          filesToUpload = validFiles;
          applySelectedFiles(validFiles);
        }
      }

      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        focusFirstInvalidField(nextErrors, FIELD_ORDER);
        return;
      }

      setSubmitting(true);
      try {
        const result = await createReport({
          institutionId,
          description: description.trim(),
          locationDetail: locationDetail.trim(),
          photos: filesToUpload,
        });
        setCreatedReport(result.report);
      } catch (error: unknown) {
        if (error instanceof ApiError) {
          const mappedErrors: Record<string, string> = {};
          for (const [serverField, fieldId] of Object.entries(
            SERVER_FIELD_MAP,
          )) {
            const message = error.fieldErrors[serverField]?.[0];
            if (message) {
              mappedErrors[fieldId] = message;
            }
          }
          const knownServerFields = Object.keys(SERVER_FIELD_MAP);
          const hasUnmappedFieldError = Object.keys(error.fieldErrors).some(
            (key) => key !== "form" && !knownServerFields.includes(key),
          );
          const mappedCount = Object.keys(mappedErrors).length;
          const generalMessage =
            error.fieldErrors.form?.[0] ??
            (error.status === 429 ||
            error.status === 413 ||
            mappedCount === 0 ||
            hasUnmappedFieldError
              ? error.message
              : null);

          const photoMessage = mappedErrors[FIELD_IDS.photos];
          if (photoMessage) {
            applySelectedFiles(
              selectedFiles.filter(
                (file) => !photoMessage.includes(file.name),
              ),
            );
          }
          pendingFocusRef.current = mappedCount > 0;
          setErrors(mappedErrors);
          setFormError(generalMessage);
        } else {
          setFormError(
            "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
          );
        }
      } finally {
        setSubmitting(false);
      }
    } finally {
      submittingRef.current = false;
    }
  }

  function handleRetryOptions() {
    setOptions({ status: "loading", items: [] });
    setOptionsAttempt((value) => value + 1);
  }

  const initialInstitutionMissing =
    options.status === "ready" &&
    initialInstitutionId !== "" &&
    !options.items.some((item) => item.id === initialInstitutionId);

  const institutionHint = initialInstitutionMissing
    ? `Institusi dari tautan tidak ditemukan di daftar institusi aktif. Pilih institusi dari daftar. ${INSTITUTION_HINT}`
    : INSTITUTION_HINT;

  return (
    <>
      {options.status === "loading" && (
        <p role="status" className="text-muted">
          Memuat daftar institusi aktif...
        </p>
      )}

      {options.status === "error" && (
        <div className="space-y-4">
          <p className="alert alert-error" role="alert">
            {options.message}
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleRetryOptions}
          >
            Coba lagi
          </button>
        </div>
      )}

      {options.status === "ready" && options.items.length === 0 && (
        <div className="surface-panel max-w-prose p-5">
          <p className="font-semibold">
            Belum ada institusi aktif di Kota Balikpapan.
          </p>
          <p className="mt-1 text-sm leading-6 text-muted">
            Laporan kendala hanya dapat dikirim untuk institusi yang sudah aktif
            di master institusi. Admin perlu menambahkan atau mengaktifkan
            institusi terlebih dahulu.
          </p>
          <button
            type="button"
            className="btn-secondary mt-4"
            onClick={handleRetryOptions}
          >
            Muat ulang daftar institusi
          </button>
        </div>
      )}

      {options.status === "ready" &&
        options.items.length > 0 &&
        (createdReport ? (
          <section
            aria-labelledby="report-success-title"
            className="surface-panel p-5 sm:p-6"
          >
            <p
              className="alert alert-success flex items-start gap-2"
              role="status"
            >
              <SuccessCheckmark className="mt-0.5" />
              <span>
                Laporan berhasil dikirim dengan status{" "}
                {reportStatusLabel(createdReport.status)}.
              </span>
            </p>
            <h2
              id="report-success-title"
              ref={successHeadingRef}
              tabIndex={-1}
              className="mt-4 text-2xl font-extrabold tracking-[-0.02em]"
            >
              Laporan Anda sudah tercatat
            </h2>
            <p className="mt-2 max-w-prose text-muted">
              Pantau status dan riwayat laporan melalui halaman Laporan saya.
              Anda dapat membuka detail laporan sekarang atau mengirim laporan
              lain untuk institusi berbeda.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href={`/laporan-saya/${createdReport.id}`}
                className="btn-primary"
              >
                Lihat detail laporan
              </Link>
              <button
                type="button"
                className="btn-secondary"
                onClick={resetForm}
              >
                Buat laporan lain
              </button>
            </div>
          </section>
        ) : (
          <div>
            {formError && (
              <p className="alert alert-error mb-5" role="alert">
                {formError}
              </p>
            )}

            <form
              noValidate
              onSubmit={handleSubmit}
              aria-busy={submitting}
              className="space-y-6"
            >
              <Field
                id={FIELD_IDS.institution}
                label="Institusi"
                error={errors[FIELD_IDS.institution]}
                hint={institutionHint}
              >
                <select
                  id={FIELD_IDS.institution}
                  name="institutionId"
                  required
                  value={institutionId}
                  disabled={submitting}
                  aria-invalid={Boolean(errors[FIELD_IDS.institution])}
                  aria-describedby={fieldDescribedBy(
                    FIELD_IDS.institution,
                    errors[FIELD_IDS.institution],
                    institutionHint,
                  )}
                  onChange={(event) => {
                    setInstitutionId(event.target.value);
                    clearError(FIELD_IDS.institution);
                  }}
                  onBlur={() => handleFieldBlur(FIELD_IDS.institution)}
                  className="input-control"
                >
                  <option value="">Pilih institusi</option>
                  {options.items.map((institution) => (
                    <option key={institution.id} value={institution.id}>
                      {institution.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                id={FIELD_IDS.description}
                label="Deskripsi kendala"
                error={errors[FIELD_IDS.description]}
                hint={DESCRIPTION_HINT}
              >
                <textarea
                  id={FIELD_IDS.description}
                  name="description"
                  rows={4}
                  maxLength={2000}
                  required
                  value={description}
                  disabled={submitting}
                  aria-invalid={Boolean(errors[FIELD_IDS.description])}
                  aria-describedby={fieldDescribedBy(
                    FIELD_IDS.description,
                    errors[FIELD_IDS.description],
                    DESCRIPTION_HINT,
                  )}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    clearError(FIELD_IDS.description);
                  }}
                  onBlur={() => handleFieldBlur(FIELD_IDS.description)}
                  className="input-control"
                />
              </Field>

              <Field
                id={FIELD_IDS.location}
                label="Lokasi detail"
                error={errors[FIELD_IDS.location]}
                hint={LOCATION_HINT}
              >
                <input
                  id={FIELD_IDS.location}
                  name="locationDetail"
                  type="text"
                  maxLength={500}
                  required
                  value={locationDetail}
                  disabled={submitting}
                  aria-invalid={Boolean(errors[FIELD_IDS.location])}
                  aria-describedby={fieldDescribedBy(
                    FIELD_IDS.location,
                    errors[FIELD_IDS.location],
                    LOCATION_HINT,
                  )}
                  onChange={(event) => {
                    setLocationDetail(event.target.value);
                    clearError(FIELD_IDS.location);
                  }}
                  onBlur={() => handleFieldBlur(FIELD_IDS.location)}
                  className="input-control"
                />
              </Field>

              <Field
                id={FIELD_IDS.photos}
                label="Foto bukti"
                error={errors[FIELD_IDS.photos]}
                hint={PHOTO_HINT}
              >
                <input
                  key={inputKey}
                  ref={fileInputRef}
                  id={FIELD_IDS.photos}
                  name="photos"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  disabled={submitting || photoChecking}
                  tabIndex={-1}
                  aria-required="true"
                  aria-invalid={Boolean(errors[FIELD_IDS.photos])}
                  aria-describedby={fieldDescribedBy(
                    FIELD_IDS.photos,
                    errors[FIELD_IDS.photos],
                    PHOTO_HINT,
                  )}
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
                <div
                  onBlur={(event) => {
                    if (
                      !event.currentTarget.contains(
                        event.relatedTarget as Node | null,
                      )
                    ) {
                      handleFieldBlur(FIELD_IDS.photos);
                    }
                  }}
                >
                <div className="grid grid-cols-3 gap-2.5">
                  {selectedFiles.map((file, index) => {
                    const previewUrl = photoPreviews[fileKey(file)];
                    return (
                      <div
                        key={fileKey(file)}
                        className="relative aspect-square overflow-hidden rounded-lg border border-line bg-track"
                      >
                        {previewUrl && (
                          <img
                            src={previewUrl}
                            alt={`Pratinjau foto ${index + 1}: ${file.name}`}
                            className="h-full w-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          className="absolute top-1 right-1 grid h-11 w-11 place-items-center rounded-lg border border-line bg-surface text-lg font-bold text-text"
                          onClick={() => removePhoto(index)}
                          disabled={submitting || photoChecking}
                          aria-label={`Hapus ${file.name} dari daftar foto`}
                          title={`Hapus ${file.name} (${formatFileSize(file.size)})`}
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                  {selectedFiles.length < MAX_PHOTOS && (
                    <button
                      ref={photoButtonRef}
                      type="button"
                      className="grid aspect-square place-items-center rounded-lg border-2 border-dashed border-input-line bg-transparent p-2 text-center text-sm font-bold text-primary disabled:border-input-line disabled:bg-track disabled:text-muted"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={submitting || photoChecking}
                      aria-describedby={fieldDescribedBy(
                        FIELD_IDS.photos,
                        errors[FIELD_IDS.photos],
                        PHOTO_HINT,
                      )}
                    >
                      {photoChecking ? "Memeriksa..." : "+ Foto"}
                    </button>
                  )}
                </div>
                <p
                  className="mt-2 text-sm text-muted"
                  role="status"
                  aria-live="polite"
                >
                  {selectedFiles.length === 0
                    ? "Belum ada foto dipilih."
                    : `${selectedFiles.length} dari ${MAX_PHOTOS} foto dipilih.`}
                </p>
                </div>
              </Field>

              <button
                type="submit"
                className="btn-primary btn-progress min-h-14 w-full"
                disabled={submitting}
                aria-busy={submitting}
              >
                <ProgressContent
                  idleLabel="Kirim laporan"
                  busyLabel="Mengirim laporan..."
                  busy={submitting}
                />
              </button>
            </form>
          </div>
        ))}
    </>
  );
}

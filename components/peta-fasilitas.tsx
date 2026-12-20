"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { StatusIcon } from "@/components/status-badge";
import type { Fasilitas, StatusAkses } from "@/lib/types";
import { INFO_STATUS } from "@/lib/status";
import { cn } from "@/lib/utils";

// Worker MapLibre di-bundle sebagai aset; lokasi bawaannya (di samping chunk) tidak ada di Next.
maplibregl.setWorkerUrl(
  new URL(
    "../node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs",
    import.meta.url,
  ).href,
);

const GAYA_PETA = "https://tiles.openfreemap.org/styles/positron";
const PUSAT_BALIKPAPAN: [number, number] = [116.8312, -1.2654];
const ZOOM_AWAL = 12;
const ZOOM_TERPILIH = 14;
const PADDING_BATAS = 60;

const LOKAL_ID: Record<string, string> = {
  "Map.Title": "Kanvas peta. Geser dengan tombol panah.",
  "Marker.Title": "Penanda peta",
  "NavigationControl.ZoomIn": "Perbesar",
  "NavigationControl.ZoomOut": "Perkecil",
  "NavigationControl.ResetBearing": "Kembalikan arah ke utara",
  "AttributionControl.ToggleAttribution": "Tampilkan atau sembunyikan atribusi",
  "AttributionControl.MapFeedback": "Masukan untuk peta",
  "CooperativeGesturesHandler.WindowsHelpText":
    "Tekan Ctrl sambil menggulir untuk memperbesar peta",
  "CooperativeGesturesHandler.MacHelpText":
    "Tekan ⌘ sambil menggulir untuk memperbesar peta",
  "CooperativeGesturesHandler.MobileHelpText":
    "Gunakan dua jari untuk menggeser peta",
};

const WARNA_PENANDA: Record<StatusAkses, string> = {
  aksesibel: "border-status-aksesibel text-status-aksesibel",
  sebagian: "border-status-sebagian text-status-sebagian",
  tidak: "border-status-tidak text-status-tidak",
  belum: "border-status-belum text-status-belum",
};

/** Permintaan dari daftar agar peta berpindah ke satu fasilitas. */
export type PermintaanPeta = { id: string; nomor: number };

function geraknyaDikurangi() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function labelPenanda(f: Fasilitas) {
  const status = INFO_STATUS[f.status].label;
  return f.skor === null
    ? `${f.nama}, ${status}`
    : `${f.nama}, ${status}, skor ${f.skor} dari 100`;
}

export function PetaFasilitas({
  semua,
  terlihat,
  terpilihId,
  permintaan,
  onPilih,
}: {
  /** Semua fasilitas; wadah penanda dibuat sekali untuk tiap fasilitas. */
  semua: Fasilitas[];
  /** Fasilitas yang lolos filter jenis. */
  terlihat: Fasilitas[];
  terpilihId: string | null;
  permintaan: PermintaanPeta | null;
  onPilih: (id: string) => void;
}) {
  const wadahPetaRef = useRef<HTMLDivElement>(null);
  const petaRef = useRef<maplibregl.Map | null>(null);

  // Elemen DOM tempat tiap penanda dirender lewat portal. Penanda terpilih
  // (tombol dengan data-dipilih) ditaruh di atas penanda lain.
  const [wadahPenanda] = useState(
    () =>
      new Map(
        semua.map((f) => {
          const elemen = document.createElement("div");
          elemen.className = "has-data-dipilih:z-10";
          return [f.id, elemen];
        }),
      ),
  );

  useEffect(() => {
    if (!wadahPetaRef.current) return;
    const peta = new maplibregl.Map({
      container: wadahPetaRef.current,
      style: GAYA_PETA,
      center: PUSAT_BALIKPAPAN,
      zoom: ZOOM_AWAL,
      attributionControl: false,
      locale: LOKAL_ID,
    });
    peta.addControl(new maplibregl.NavigationControl(), "top-right");
    peta.addControl(
      new maplibregl.AttributionControl({ compact: false }),
      "bottom-right",
    );
    petaRef.current = peta;
    return () => {
      peta.remove();
      petaRef.current = null;
    };
  }, []);

  useEffect(() => {
    const peta = petaRef.current;
    if (!peta) return;
    const penanda = terlihat.flatMap((f) => {
      const elemen = wadahPenanda.get(f.id);
      if (!elemen) return [];
      return [
        new maplibregl.Marker({ element: elemen, anchor: "center" })
          .setLngLat([f.lokasi.lng, f.lokasi.lat])
          .addTo(peta),
      ];
    });
    return () => penanda.forEach((m) => m.remove());
  }, [terlihat, wadahPenanda]);

  // Sesuaikan tampilan ke semua penanda yang tampil: saat dimuat (tanpa
  // animasi) dan tiap kali filter berubah (beranimasi kecuali gerak dikurangi).
  const sudahDisesuaikanRef = useRef(false);
  useEffect(() => {
    const peta = petaRef.current;
    if (!peta || terlihat.length === 0) return;
    const batas = new maplibregl.LngLatBounds();
    for (const f of terlihat) batas.extend([f.lokasi.lng, f.lokasi.lat]);
    peta.fitBounds(batas, {
      padding: PADDING_BATAS,
      maxZoom: ZOOM_TERPILIH,
      animate: sudahDisesuaikanRef.current && !geraknyaDikurangi(),
    });
    sudahDisesuaikanRef.current = true;
  }, [terlihat]);

  useEffect(() => {
    const peta = petaRef.current;
    if (!peta || !permintaan) return;
    const f = semua.find((x) => x.id === permintaan.id);
    if (!f) return;
    const tujuan = {
      center: [f.lokasi.lng, f.lokasi.lat] as [number, number],
      zoom: Math.max(peta.getZoom(), ZOOM_TERPILIH),
    };
    if (geraknyaDikurangi()) peta.jumpTo(tujuan);
    else peta.flyTo(tujuan);
  }, [permintaan, semua]);

  return (
    <div
      role="region"
      aria-label="Peta fasilitas"
      className="relative h-[360px] overflow-hidden rounded-xl border border-border lg:h-[max(480px,calc(100vh-8rem))]"
    >
      <p className="sr-only">
        Semua informasi pada peta juga tersedia di daftar fasilitas.
      </p>
      <div ref={wadahPetaRef} className="h-full w-full" />

      {semua.map((f) => {
        const elemen = wadahPenanda.get(f.id);
        if (!elemen) return null;
        const dipilih = f.id === terpilihId;
        return createPortal(
          <button
            type="button"
            aria-label={`${labelPenanda(f)}${dipilih ? ", dipilih" : ""}`}
            data-dipilih={dipilih || undefined}
            onClick={() => onPilih(f.id)}
            className={cn(
              "flex size-11 cursor-pointer items-center justify-center rounded-full border-2 bg-white shadow-md",
              WARNA_PENANDA[f.status],
              dipilih && "ring-4 ring-primary ring-offset-2",
            )}
          >
            <StatusIcon status={f.status} className="size-6" />
          </button>,
          elemen,
          f.id,
        );
      })}
    </div>
  );
}

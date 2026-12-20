"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import Supercluster from "supercluster";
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
/** Radius pengelompokan dalam piksel layar (ukuran penanda 44px). */
const RADIUS_KELOMPOK = 44;
/** Di atas zoom ini supercluster tidak lagi mengelompokkan. */
const ZOOM_MAKS_KELOMPOK = 16;
const ZOOM_MAKS_PERBESAR = 18;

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

const KELAS_KELOMPOK =
  "flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-primary text-base font-bold text-primary-foreground shadow-md";

/** Permintaan dari daftar agar peta berpindah ke satu fasilitas. */
export type PermintaanPeta = { id: string; nomor: number };

type IndeksKelompok = Supercluster<{ id: string }>;

/** Yang digambar di peta: penanda satu fasilitas, atau kelompok beberapa fasilitas. */
type Fitur =
  | { jenis: "tunggal"; id: string }
  | {
      jenis: "kelompok";
      clusterId: number;
      lng: number;
      lat: number;
      ids: string[];
    };

function geraknyaDikurangi() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function labelPenanda(f: Fasilitas) {
  const status = INFO_STATUS[f.status].label;
  return f.skor === null
    ? `${f.nama}, ${status}`
    : `${f.nama}, ${status}, skor ${f.skor} dari 100`;
}

function kunciFitur(fitur: Fitur[]) {
  return fitur
    .map((f) => (f.jenis === "tunggal" ? `t:${f.id}` : `k:${f.ids.join(",")}`))
    .join("|");
}

/** Fitur yang tampil di area peta saat ini, dikelompokkan sesuai zoom. */
function hitungFitur(peta: maplibregl.Map, indeks: IndeksKelompok): Fitur[] {
  const b = peta.getBounds();
  const hasil = indeks.getClusters(
    [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
    peta.getZoom(),
  );
  return hasil.map((h): Fitur => {
    const [lng, lat] = h.geometry.coordinates;
    if ("cluster" in h.properties && h.properties.cluster) {
      const clusterId = h.properties.cluster_id;
      const ids = indeks.getLeaves(clusterId, Infinity).map((l) => l.properties.id);
      return { jenis: "kelompok", clusterId, lng, lat, ids };
    }
    return { jenis: "tunggal", id: (h.properties as { id: string }).id };
  });
}

/** Zoom bulat terkecil (mulai dari `dari`) tempat fasilitas tampil sebagai penanda tunggal. */
function zoomTunggal(indeks: IndeksKelompok, id: string, dari: number) {
  for (let z = Math.floor(dari); z <= ZOOM_MAKS_KELOMPOK; z++) {
    const tunggal = indeks
      .getClusters([-180, -85, 180, 85], z)
      .some(
        (h) =>
          !("cluster" in h.properties && h.properties.cluster) &&
          (h.properties as { id: string }).id === id,
      );
    if (tunggal) return z;
  }
  return ZOOM_MAKS_KELOMPOK + 1;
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

  // Elemen DOM tempat tiap penanda tunggal dirender lewat portal. Penanda
  // terpilih (tombol dengan data-dipilih) ditaruh di atas penanda lain.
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

  const indeks = useMemo(
    () =>
      new Supercluster<{ id: string }>({
        radius: RADIUS_KELOMPOK,
        maxZoom: ZOOM_MAKS_KELOMPOK,
      }).load(
        terlihat.map((f) => ({
          type: "Feature" as const,
          geometry: { type: "Point" as const, coordinates: [f.lokasi.lng, f.lokasi.lat] },
          properties: { id: f.id },
        })),
      ),
    [terlihat],
  );
  const indeksRef = useRef(indeks);
  const perbaruiRef = useRef<(() => void) | null>(null);

  const [fitur, setFitur] = useState<Fitur[]>([]);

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

    // Hitung ulang kelompok tiap kali kamera bergerak (zoom, geser, fitBounds).
    let kunciLama = "";
    const perbarui = () => {
      const baru = hitungFitur(peta, indeksRef.current);
      const kunci = kunciFitur(baru);
      if (kunci === kunciLama) return;
      kunciLama = kunci;
      setFitur(baru);
    };
    peta.on("move", perbarui);

    petaRef.current = peta;
    perbaruiRef.current = perbarui;
    return () => {
      peta.off("move", perbarui);
      peta.remove();
      petaRef.current = null;
      perbaruiRef.current = null;
    };
  }, []);

  // Harus sebelum efek fitBounds: kamera yang bergerak membaca indeks terbaru.
  // Dihitung ulang juga di sini, untuk filter yang tidak menggeser kamera.
  useEffect(() => {
    indeksRef.current = indeks;
    perbaruiRef.current?.();
  }, [indeks]);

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

  // Pasang penanda tunggal dan kelompok sesuai hasil pengelompokan.
  useEffect(() => {
    const peta = petaRef.current;
    if (!peta) return;
    const idTerlihat = new Set(terlihat.map((f) => f.id));
    const namaDari = new Map(semua.map((f) => [f.id, f.nama]));

    const penanda = fitur.flatMap((ft) => {
      if (ft.jenis === "tunggal") {
        const f = semua.find((x) => x.id === ft.id);
        const elemen = wadahPenanda.get(ft.id);
        if (!f || !elemen || !idTerlihat.has(ft.id)) return [];
        return [
          new maplibregl.Marker({ element: elemen, anchor: "center" })
            .setLngLat([f.lokasi.lng, f.lokasi.lat])
            .addTo(peta),
        ];
      }

      const nama = ft.ids.map((id) => namaDari.get(id) ?? id);
      const tombol = document.createElement("button");
      tombol.type = "button";
      tombol.className = KELAS_KELOMPOK;
      tombol.textContent = String(ft.ids.length);
      tombol.setAttribute(
        "aria-label",
        `${ft.ids.length} fasilitas berdekatan: ${nama.join(", ")}. Perbesar peta.`,
      );
      tombol.addEventListener("click", () => {
        const idx = indeksRef.current;
        const batas = new maplibregl.LngLatBounds();
        for (const daun of idx.getLeaves(ft.clusterId, Infinity)) {
          const [lng, lat] = daun.geometry.coordinates;
          batas.extend([lng, lat]);
        }
        const kamera = peta.cameraForBounds(batas, { padding: PADDING_BATAS });
        const tujuan = {
          center: kamera?.center ?? ([ft.lng, ft.lat] as [number, number]),
          zoom: Math.min(
            Math.max(kamera?.zoom ?? 0, idx.getClusterExpansionZoom(ft.clusterId)),
            ZOOM_MAKS_PERBESAR,
          ),
        };
        // Tombol kelompok hilang setelah diperbesar; fokus dipindah ke kanvas
        // supaya tidak jatuh ke awal halaman.
        peta.getCanvas().focus();
        if (geraknyaDikurangi()) peta.jumpTo(tujuan);
        else peta.flyTo(tujuan);
      });

      return [
        new maplibregl.Marker({ element: tombol, anchor: "center" })
          .setLngLat([ft.lng, ft.lat])
          .addTo(peta),
      ];
    });
    return () => penanda.forEach((m) => m.remove());
  }, [fitur, semua, terlihat, wadahPenanda]);

  useEffect(() => {
    const peta = petaRef.current;
    if (!peta || !permintaan) return;
    const f = semua.find((x) => x.id === permintaan.id);
    if (!f) return;
    // Bila fasilitas sedang di dalam kelompok, perbesar sampai penandanya tunggal.
    const dasar = Math.max(peta.getZoom(), ZOOM_TERPILIH);
    const tujuan = {
      center: [f.lokasi.lng, f.lokasi.lat] as [number, number],
      zoom: Math.max(dasar, zoomTunggal(indeksRef.current, f.id, dasar)),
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

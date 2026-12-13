"use client";

import Image from "next/image";
import { useState } from "react";
import { pickLanguage, type Bilingual } from "@/lib/localization";
import { useUiPreferences } from "./ui-preferences";

const FALLBACK = "/images/seed/accessibility-audit.svg";

export function EvidenceImage({
  src,
  alt,
  className,
  width = 640,
  height = 420,
}: {
  src: string | null | undefined;
  alt: string | Bilingual;
  className?: string;
  width?: number;
  height?: number;
}) {
  // Simpan hanya URL yang gagal dimuat; sumber gambar diturunkan saat render
  // sehingga perubahan prop `src` langsung terpakai tanpa effect.
  const { language } = useUiPreferences();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const wantedSrc = src || FALLBACK;
  const imageSrc = failedSrc === wantedSrc ? FALLBACK : wantedSrc;

  return (
    <Image
      src={imageSrc}
      alt={typeof alt === "string" ? alt : pickLanguage(alt, language)}
      width={width}
      height={height}
      unoptimized
      className={className}
      onError={() => {
        if (imageSrc !== FALLBACK) setFailedSrc(wantedSrc);
      }}
    />
  );
}

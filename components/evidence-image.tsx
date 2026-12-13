"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const FALLBACK = "/images/seed/accessibility-audit.svg";

export function EvidenceImage({
  src,
  alt,
  className,
  width = 640,
  height = 420,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
}) {
  const [imageSrc, setImageSrc] = useState(src || FALLBACK);
  useEffect(() => setImageSrc(src || FALLBACK), [src]);

  return (
    <Image
      src={imageSrc}
      alt={alt}
      width={width}
      height={height}
      unoptimized
      className={className}
      onError={() => {
        if (imageSrc !== FALLBACK) setImageSrc(FALLBACK);
      }}
    />
  );
}

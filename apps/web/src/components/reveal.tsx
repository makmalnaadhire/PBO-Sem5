"use client";

import {
  useLayoutEffect,
  useRef,
  type ComponentPropsWithoutRef,
} from "react";
import { currentEffectiveMotion } from "@/lib/motion";

type RevealProps = ComponentPropsWithoutRef<"div"> & {
  as?: "div" | "section" | "article";
};

/**
 * Isi muncul halus saat pertama kali tergulir ke layar.
 * Isi tetap terlihat bila animasi dikurangi atau IntersectionObserver tidak ada.
 */
export function Reveal({ as = "div", ...props }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (
      !element ||
      typeof IntersectionObserver === "undefined" ||
      currentEffectiveMotion() !== "full"
    ) {
      return;
    }

    element.dataset.reveal = "pending";
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        element.dataset.reveal = "shown";
        observer.disconnect();
      }
    });
    observer.observe(element);

    return () => {
      observer.disconnect();
      delete element.dataset.reveal;
    };
  }, []);

  const Tag = as as "div";
  return <Tag {...props} ref={ref} />;
}

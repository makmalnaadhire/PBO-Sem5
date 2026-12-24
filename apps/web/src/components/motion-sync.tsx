"use client";

import { useEffect } from "react";
import { applyMotion, subscribeMotion } from "@/lib/motion";

export function MotionSync() {
  useEffect(() => {
    applyMotion();
    return subscribeMotion(() => {});
  }, []);

  return null;
}

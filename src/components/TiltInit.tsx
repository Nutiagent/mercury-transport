"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { initTilt } from "@/lib/tilt";

/** Turns on the [data-tilt] effect after every page change. */
export function TiltInit() {
  const path = usePathname();
  useEffect(() => {
    const t = setTimeout(() => initTilt(), 50);
    return () => clearTimeout(t);
  }, [path]);
  return null;
}

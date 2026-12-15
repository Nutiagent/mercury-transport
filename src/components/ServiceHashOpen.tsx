"use client";

import { useEffect } from "react";

/** Opens the service details on /teenused when the URL points at one (/teenused#puksiirabi). Mirrored in ghl/src/mercury.js. */
export function ServiceHashOpen() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const d = id ? (document.getElementById(id)?.querySelector("[data-service-details]") as HTMLDetailsElement | null) : null;
      if (d) d.open = true;
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}

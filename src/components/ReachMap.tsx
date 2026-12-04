"use client";

import { useEffect, useRef } from "react";
import { estoniaMap as m, towns } from "@/content/estonia-map";
import { estimate, initReachMap } from "@/lib/reachMap";
import { site } from "@/config/site";
import { SectionLabel } from "./SectionLabel";
import { CallButton } from "./CallButton";

/** Towns that get a name on the map itself (the rest are dots and buttons). */
const LABELLED = new Set(["Tallinn", "Tartu", "Narva", "Pärnu", "Viljandi", "Rakvere", "Kuressaare", "Haapsalu", "Võru", "Paide", "Kärdla", "Valga"]);

const pos = (lat: number, lon: number) => ({ x: (lon - m.lon0) * m.k * m.sx, y: (m.lat1 - lat) * m.sx });

/**
 * "Kui kaugel sa oled?": click the map, a town or your own location, and a truck drives there from Tallinn.
 * All behaviour lives in src/lib/reachMap.ts, which the GHL export reuses as is.
 */
export function ReachMap() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? initReachMap(ref.current) : undefined), []);
  const base = pos(59.437, 24.754);
  const tartu = estimate(58.378, 26.729);

  return (
    <section
      ref={ref}
      id="kaugus"
      data-reach
      data-lon0={m.lon0}
      data-lat1={m.lat1}
      data-k={m.k}
      data-sx={m.sx}
      aria-labelledby="reach-title"
      className="reach relative scroll-mt-24 overflow-hidden border-t border-line bg-ink py-20 md:py-28"
    >
      <div className="wrap grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-4">
          <SectionLabel>Kogu Eesti</SectionLabel>
          <h2 id="reach-title" className="display mt-6 text-[clamp(2.4rem,5.4vw,4.4rem)]">
            Kui kaugel sa oled?
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-bone-dim text-pretty">
            Klõpsa kaardil oma asukohta või vali linn. Näed, kui pikk sõit on meie baasist Tallinnas.
          </p>

          <div aria-live="polite" className="mt-8 border-y border-line py-6">
            <p className="text-sm font-semibold text-steel-2" data-place>
              Tartu
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-6">
              <div>
                <dt className="label text-steel">Teekond</dt>
                <dd className="display mt-2 text-[clamp(2.4rem,4vw,3.4rem)] tabular-nums">
                  <span data-km>{tartu.km}</span>
                  <span className="ml-1 text-[0.45em] text-steel-2">km</span>
                </dd>
              </div>
              <div>
                <dt className="label text-steel">Sõiduaeg</dt>
                <dd className="display mt-2 whitespace-nowrap text-[clamp(1.5rem,2.2vw,2rem)] leading-[1.6] tabular-nums" data-time>
                  {tartu.time}
                </dd>
              </div>
            </dl>
            <p className="mt-3 min-h-6 text-sm text-amber" data-note />
          </div>

          <div className="mt-8 grid gap-3 xs:flex xs:flex-wrap">
            <CallButton size="lg" className="w-full xs:w-auto" label={`Helista ${site.phone.display}`} />
            <button
              type="button"
              data-geo
              className="inline-flex min-h-14 w-full items-center justify-center gap-2 border border-line px-6 font-semibold text-bone transition-colors hover:border-bone/60 xs:w-auto"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
              </svg>
              Kus ma olen?
            </button>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-steel text-pretty">
            Arvestus on ligikaudne: linnulend pluss 15% teekonna jaoks ja keskmine kiirus 80 km/h. Täpse aja ütleme telefonis.
          </p>
        </div>

        <div className="lg:col-span-8">
          <svg
            data-reach-map
            viewBox={`0 0 ${m.W} ${m.H}`}
            role="img"
            aria-label="Eesti kaart. Klõpsa kohta, et näha kaugust Tallinnast."
            className="reach-map block h-auto w-full cursor-crosshair select-none"
          >
            <defs>
              <path id="reach-mainland" d={m.mainland} />
              <path id="reach-islands" d={m.islands} />
              <pattern id="reach-dots" width="9" height="9" patternUnits="userSpaceOnUse">
                <circle cx="4.5" cy="4.5" r="1.15" fill="rgb(242 237 228 / 0.22)" />
              </pattern>
              <radialGradient id="reach-base-glow">
                <stop offset="0" stopColor="#ff5b1a" stopOpacity="0.55" />
                <stop offset="1" stopColor="#ff5b1a" stopOpacity="0" />
              </radialGradient>
              <filter id="reach-blur" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" />
              </filter>
            </defs>

            <path d={m.context} fill="#111215" />
            <g className="reach-land">
              <use href="#reach-mainland" data-land="mainland" fill="#141518" />
              <use href="#reach-islands" data-land="island" fill="#141518" />
              <use href="#reach-mainland" data-land="mainland" fill="url(#reach-dots)" stroke="rgb(242 237 228 / 0.28)" strokeWidth="1.2" />
              <use href="#reach-islands" data-land="island" fill="url(#reach-dots)" stroke="rgb(242 237 228 / 0.28)" strokeWidth="1.2" />
            </g>
            <path d={m.lake} fill="#09090a" stroke="rgb(242 237 228 / 0.28)" strokeWidth="1.2" pointerEvents="none" />

            {/* towns */}
            <g pointerEvents="none">
              {towns
                .filter((t) => t.name !== "Tallinn")
                .map((t) => {
                  const p = pos(t.lat, t.lon);
                  return (
                    <g key={t.name} transform={`translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`}>
                      <circle r="3" fill="rgb(242 237 228 / 0.55)" />
                      {LABELLED.has(t.name) && (
                        <text x={t.lon > 27.8 ? -8 : 8} y="4" textAnchor={t.lon > 27.8 ? "end" : "start"} className="reach-town">
                          {t.name}
                        </text>
                      )}
                    </g>
                  );
                })}
            </g>

            {/* route + truck */}
            <path data-route-glow fill="none" stroke="#ff5b1a" strokeWidth="9" strokeLinecap="round" opacity="0.35" filter="url(#reach-blur)" />
            <path data-route fill="none" stroke="#ff5b1a" strokeWidth="3" strokeLinecap="round" />
            <g data-dest className="reach-dest" pointerEvents="none">
              <circle r="16" fill="none" stroke="#ffb21e" strokeWidth="1.5" className="reach-dest-ring" />
              <circle r="5" fill="#ffb21e" />
            </g>

            {/* base */}
            <g transform={`translate(${base.x.toFixed(1)},${base.y.toFixed(1)})`} pointerEvents="none">
              <circle r="46" fill="url(#reach-base-glow)" className="reach-base-glow" />
              <circle r="7" fill="#ff5b1a" />
              <circle r="12" fill="none" stroke="#ff5b1a" strokeWidth="1.5" />
              <text x="-16" y="-20" textAnchor="end" className="reach-town reach-town--base">
                Tallinn
              </text>
            </g>

            <g data-truck style={{ opacity: 0 }} pointerEvents="none">
              <circle r="14" fill="#ff5b1a" opacity="0.25" filter="url(#reach-blur)" />
              <rect x="-11" y="-6" width="22" height="12" rx="2" fill="#ff5b1a" stroke="#09090a" strokeWidth="1.5" />
              <rect x="4" y="-5" width="6" height="10" rx="1.5" fill="#09090a" opacity="0.55" />
              <circle cx="12" cy="-3.5" r="1.6" fill="#fff7e0" />
              <circle cx="12" cy="3.5" r="1.6" fill="#fff7e0" />
            </g>
          </svg>

          <div className="mt-6 flex flex-wrap gap-2" aria-label="Vali linn">
            {towns
              .filter((t) => t.name !== "Tallinn")
              .map((t) => (
                <button
                  key={t.name}
                  type="button"
                  data-town
                  data-name={t.name}
                  data-lat={t.lat}
                  data-lon={t.lon}
                  data-island={t.island ? "1" : "0"}
                  aria-pressed={t.name === "Tartu"}
                  className="reach-chip border border-line px-3 py-2 text-sm text-bone-dim transition-colors hover:border-bone/50 hover:text-bone"
                >
                  {t.name}
                </button>
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}

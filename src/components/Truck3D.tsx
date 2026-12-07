"use client";

/* eslint-disable @next/next/no-img-element -- plain <img> keeps the markup portable to the static GHL export */
import { useEffect, useRef } from "react";
import { initTruck3d } from "@/lib/truck3d";
import { SectionLabel } from "./SectionLabel";

const SPECS = [
  ["Hüdrauliline kraana", "Tõstab auto kraavist või kitsast kohast platvormile."],
  ["Pikk platvorm", "Mahub sõiduauto, maastur või väike kaubik."],
  ["Lisatuled ja vilkur", "Töötame ka öösel, vihmas ja lumes."],
] as const;

/**
 * "Vaata autot igast küljest": a turnable 3D model of our red Volvo.
 * The poster (the cut-out photo) shows until the model is loaded, so nothing jumps.
 * Behaviour in src/lib/truck3d.ts, shared with the GHL export.
 */
export function Truck3D() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? initTruck3d(ref.current) : undefined), []);

  return (
    <section
      ref={ref}
      id="3d"
      data-truck3d
      data-src="https://d2ol7oe51mr4n9.cloudfront.net/user_3L8xmOQBdzRxWsRqOEqpgzXu4vs/0bb34858-5fe1-46da-860f-becd1fe27809.glb"
      data-lib="/media/3d/model-viewer.min.js"
      data-alt="Mercury Transporti punase Volvo puksiirauto 3D-mudel, mida saab hiirega või sõrmega pöörata"
      aria-labelledby="truck3d-title"
      className="truck3d relative isolate overflow-hidden border-t border-line bg-ink py-20 md:py-28"
    >
      <div aria-hidden className="truck3d-floor absolute inset-0 -z-10" />
      <div className="wrap grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-4">
          <SectionLabel>3D</SectionLabel>
          <h2 id="truck3d-title" className="display mt-6 text-[clamp(2.4rem,5.4vw,4.4rem)]">
            Vaata autot igast küljest
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-bone-dim text-pretty">
            See on meie punane Volvo. Keera seda hiire või sõrmega ja vaata, millega sulle appi tuleme.
          </p>
          <ul className="mt-8 border-t border-line">
            {SPECS.map(([t, d]) => (
              <li key={t} className="border-b border-line py-4">
                <p className="font-semibold">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-bone-dim">{d}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-8">
          <div className="truck3d-frame relative aspect-[4/3] sm:aspect-[16/10]">
            <div aria-hidden className="truck3d-glow absolute inset-0" />
            <img
              src="/media/photos/volvo-cutout-sm.webp"
              alt=""
              loading="lazy"
              decoding="async"
              className="truck3d-poster absolute inset-[8%] size-[84%] object-contain"
            />
            <div data-truck3d-stage className="absolute inset-0" />
            <p className="truck3d-hint pointer-events-none absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap text-sm text-steel-2">
              <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" />
                <path d="M18 3v4h-4M6 21v-4h4" />
              </svg>
              Lohista, et pöörata
            </p>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2" aria-label="Vali vaade">
            {[
              ["front", "Eest"],
              ["side", "Küljelt"],
              ["back", "Tagant"],
              ["top", "Ülevalt"],
            ].map(([v, l]) => (
              <button
                key={v}
                type="button"
                data-view={v}
                aria-pressed={v === "front"}
                className="reach-chip border border-line px-4 py-2 text-sm text-bone-dim transition-colors hover:border-bone/50 hover:text-bone"
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

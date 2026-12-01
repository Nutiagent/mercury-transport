"use client";

/* eslint-disable @next/next/no-img-element -- plain <img> keeps the markup portable to the static GHL export */
import Link from "next/link";
import { useState } from "react";
import { fleet, fleetTotal, photos } from "@/content/fleet";
import { Arrow } from "./Button";
import { SectionLabel } from "./SectionLabel";

const PIN_ON = "bg-signal text-ink border-signal scale-110";
const PIN_OFF = "bg-ink/75 text-bone border-bone/40";
const TAB_ON = "border-signal text-bone";
const TAB_OFF = "border-line text-steel-2";

/**
 * The real fleet: the line-up photo with a pin on every vehicle.
 * Picking a pin (or a tab) opens that vehicle's card.
 * The behaviour is mirrored in ghl/src/mercury.js through the data-fleet-* hooks.
 */
export function FleetShowcase({ index = "04", id = "autopark" }: { index?: string; id?: string }) {
  const [active, setActive] = useState(0);
  const srcSet = (p: { src: string; srcSm: string }) => `${p.srcSm} 960w, ${p.src} 1920w`;

  return (
    <section id={id} aria-labelledby={`${id}-title`} data-fleet className="scroll-mt-24 border-t border-line bg-ink py-20 md:py-28">
      <div className="wrap">
        <div className="grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <SectionLabel index={index}>Autopark</SectionLabel>
            <h2 id={`${id}-title`} className="display mt-6 text-[clamp(2.4rem,6vw,5rem)]">
              Päris autod. <span className="text-steel-2">Õige auto igale tööle.</span>
            </h2>
          </div>
          <p className="max-w-md text-lg leading-relaxed text-bone-dim text-pretty md:col-span-5">
            {fleetTotal} sõidukit kraanaga puksiirautost maasturi ja haagiseni. Vali auto pildilt ja vaata, milleks see sobib.
          </p>
        </div>
      </div>

      {/* Line-up with pins: scrolls sideways on small screens */}
      <div className="mt-12 overflow-x-auto overscroll-x-contain [scrollbar-width:none] md:mt-16 [&::-webkit-scrollbar]:hidden">
        <div className="relative mx-auto aspect-[2048/720] min-w-[860px] max-w-[1600px] lg:min-w-0">
          <img
            src={photos.lineup.src}
            srcSet={srcSet(photos.lineup)}
            sizes="(min-width: 1600px) 1600px, max(100vw, 860px)"
            alt={photos.lineup.alt}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/30" />
          {fleet.map((v, i) =>
            v.pins.map((p, k) => (
              <button
                key={`${v.id}-${k}`}
                type="button"
                data-fleet-pin={i}
                aria-label={`${v.name}: ${v.type}`}
                aria-pressed={active === i}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                className={`label absolute z-10 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border text-[0.7rem] backdrop-blur transition-[transform,background-color,color] duration-300 hover:scale-110 ${
                  active === i ? PIN_ON : PIN_OFF
                }`}
              >
                <span aria-hidden className="absolute inset-0 animate-ping rounded-full border border-signal/60 [animation-duration:2.4s]" />
                {String(i + 1).padStart(2, "0")}
              </button>
            )),
          )}
        </div>
      </div>
      <p className="wrap label mt-3 text-steel md:hidden" aria-hidden>
        ← Libista pilti →
      </p>

      <div className="wrap mt-10 md:mt-14">
        <div className="grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-4">
          {fleet.map((v, i) => (
            <button
              key={v.id}
              type="button"
              data-fleet-tab={i}
              aria-pressed={active === i}
              onClick={() => setActive(i)}
              className={`flex min-h-20 flex-col items-start justify-center gap-1 border-t-2 bg-ink px-4 py-3 text-left transition-colors hover:text-bone ${
                active === i ? TAB_ON : TAB_OFF
              }`}
            >
              <span className="label text-steel">
                {String(i + 1).padStart(2, "0")} · {v.count} tk
              </span>
              <span className="font-semibold">{v.name}</span>
            </button>
          ))}
        </div>

        {fleet.map((v, i) => (
          <article
            key={v.id}
            data-fleet-panel={i}
            hidden={active !== i}
            aria-label={`${v.name}: ${v.type}`}
            className="mt-px grid border border-line bg-carbon lg:grid-cols-12"
          >
            <div className="relative aspect-[4/3] overflow-hidden lg:col-span-7 lg:aspect-auto lg:min-h-[30rem]">
              <img
                src={v.photo.src}
                srcSet={srcSet(v.photo)}
                sizes="(min-width: 1024px) 58vw, 100vw"
                alt={v.photo.alt}
                loading="lazy"
                decoding="async"
                className="rise absolute inset-0 size-full object-cover"
              />
              <span className="label absolute left-4 top-4 bg-ink/75 px-2 py-1 text-bone/80 backdrop-blur">
                {String(i + 1).padStart(2, "0")} / {String(fleet.length).padStart(2, "0")}
              </span>
            </div>
            <div className="flex flex-col p-6 sm:p-8 lg:col-span-5 lg:p-10">
              <p className="label text-signal">{v.type}</p>
              <h3 className="display mt-4 text-[clamp(2rem,3.4vw,3rem)]">{v.name}</h3>
              <p className="label mt-3 text-steel">Autopargis: {v.count} tk</p>
              <p className="mt-6 leading-relaxed text-bone-dim text-pretty">{v.text}</p>
              <p className="label mt-8 text-steel">Sobib näiteks</p>
              <ul className="mt-3 border-t border-line">
                {v.fits.map((f) => (
                  <li key={f} className="flex items-center gap-3 border-b border-line py-3">
                    <span aria-hidden className="size-1.5 bg-signal" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={`/teenused/${v.service.slug}`}
                className="group mt-8 inline-flex min-h-12 items-center gap-2 self-start font-semibold text-bone underline decoration-line underline-offset-8 hover:decoration-signal lg:mt-auto lg:pt-8"
              >
                {v.service.label} <Arrow />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

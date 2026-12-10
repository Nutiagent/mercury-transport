"use client";

/* eslint-disable @next/next/no-img-element -- plain <img> keeps the markup portable to the static GHL export */
import { useEffect, useRef } from "react";
import { initHeroClock } from "@/lib/heroClock";
import { site } from "@/config/site";
import { Arrow, LinkButton } from "./Button";
import { CallButton } from "./CallButton";

/**
 * Home hero: our own red Volvo, cut out of the owner's photo, rolls onto a dark stage.
 * Headlights and the roof beacon come on once it stops; scrolling pushes the truck towards the viewer.
 * Scroll and pointer only set CSS variables (--p, --mx, --my) on the section; all movement is CSS.
 * After dark in Tallinn the stage turns to night (src/lib/heroClock.ts).
 * Mirrored in ghl/src/mercury.js (data-hero).
 */
export function TruckHero() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => (ref.current ? initHeroClock(ref.current) : undefined), []);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const p = Math.min(1, Math.max(0, window.scrollY / el.offsetHeight));
        el.style.setProperty("--p", p.toFixed(4));
      });
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      el.style.setProperty("--mx", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
      el.style.setProperty("--my", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={ref} data-hero aria-labelledby="hero-title" className="hero relative isolate overflow-hidden bg-ink">
      {/* stage: back wall glow, horizon, floor */}
      <div aria-hidden className="hero-stage absolute inset-0 -z-10" />
      <p aria-hidden className="hero-word display pointer-events-none absolute inset-x-0 select-none whitespace-nowrap text-center">
        Puksiirabi
      </p>

      <div className="wrap relative flex min-h-[inherit] flex-col pt-[calc(var(--header-h)+2.5rem)] lg:justify-center lg:pt-[var(--header-h)]">
        <div className="hero-copy relative z-10 max-w-[38rem]">
          <p className="rise flex items-center gap-3 text-sm font-semibold text-bone/80">
            <span className="beacon size-2 rounded-full bg-amber" aria-hidden />
            Ööpäev läbi, ka pühadel
          </p>
          <h1 id="hero-title" className="display rise mt-5 text-[clamp(2.7rem,11vw,3.6rem)] [animation-delay:80ms] sm:text-[clamp(3.4rem,8vw,4.8rem)] lg:text-[clamp(4.2rem,6vw,6.4rem)]">
            Puksiirabi ja veod üle Eesti
          </h1>
          <p className="rise mt-6 max-w-[30rem] text-[1.05rem] leading-relaxed text-bone/80 [animation-delay:160ms] text-pretty lg:text-lg">
            Auto jäi seisma, ostsid uue sõiduki või on vaja minikopp objektile viia? Meil on kraanaga puksiirauto, platvormautod ja haagised. Helista ja ütle, kus oled.
          </p>
          <div className="rise mt-8 grid gap-3 [animation-delay:240ms] xs:flex xs:flex-wrap">
            <CallButton size="lg" className="w-full xs:w-auto" label={`Helista ${site.phone.display}`} />
            <LinkButton href="/kontakt#paring" variant="secondary" size="lg" className="w-full xs:w-auto">
              Küsi hinda <Arrow />
            </LinkButton>
          </div>
        </div>

        {/* the truck */}
        <div className="hero-truck-wrap relative mt-6 lg:absolute lg:bottom-[9%] lg:right-[var(--gutter)] lg:mt-0 lg:w-[min(50vw,56rem)]">
          <div className="hero-truck relative aspect-[1600/1190]">
            <span aria-hidden className="hero-shadow absolute" />
            <span aria-hidden className="hero-beam absolute" />
            <img
              src="/media/photos/volvo-cutout.webp"
              srcSet="/media/photos/volvo-cutout-sm.webp 900w, /media/photos/volvo-cutout.webp 1600w"
              sizes="(min-width: 1024px) 50vw, 100vw"
              alt="Mercury Transporti punane Volvo puksiirauto, kabiinil telefoninumber 5685 5138"
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 size-full object-contain"
            />
            <span aria-hidden className="hero-lamp absolute left-[13.5%] top-[79%]" />
            <span aria-hidden className="hero-lamp absolute left-[23%] top-[79%]" />
            <span aria-hidden className="hero-lamp hero-lamp--main absolute left-[36%] top-[81%]" />
            <span aria-hidden className="hero-beacon absolute left-[36.5%] top-[2%]" />
          </div>
        </div>

        <p className="hero-note relative z-10 flex items-center gap-2.5 mt-2 pb-10 text-sm text-steel-2 lg:absolute lg:bottom-10 lg:left-[var(--gutter)] lg:mt-0 lg:pb-0">
          <span className="hero-live-dot" aria-hidden />
          <span data-clock>Sama number on meie autode küljel. Tallinn ja kogu Eesti.</span>
        </p>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { CallButton } from "./CallButton";
import { Arrow, LinkButton } from "./Button";
import { initHeroClock } from "@/lib/heroClock";

const CDN = "https://d2ol7oe51mr4n9.cloudfront.net/user_3L8xmOQBdzRxWsRqOEqpgzXu4vs/";

export const FILMS = {
  /** The owner's brand film (first version of the site), re-encoded in high quality from the original */
  brand: {
    desktop: "/media/hq-film-1080.mp4",
    tablet: "/media/hq-film-720.mp4",
    mobile: "/media/hq-film-mobile.mp4",
    poster: "/media/hq-film-poster.jpg",
    posterMobile: "/media/hq-film-poster-mobile.jpg",
    alt: "Puksiirauto saabub öösel vihmas ja tõstab avariilise auto platvormile",
  },
  /** Higgsfield clip of our own red Volvo with the crane, at night in the fog */
  volvo: {
    desktop: `${CDN}8f59316f-ce2e-446f-96b6-307644becb3b.mp4`,
    tablet: `${CDN}5ffd172a-5fe3-4af6-91fc-d5fce2a25c25.mp4`,
    mobile: `${CDN}7d2f957a-ee53-44dd-98f6-466e728b6846.mp4`,
    poster: `${CDN}78d8b221-8777-484f-901e-7c345a072980.jpg`,
    posterMobile: `${CDN}7a9ddbe5-912b-49e4-bc01-374f71683aff.jpg`,
    alt: "Mercury punane Volvo kraanaga puksiirauto saabub öösel udusel metsateel, tuled põlemas",
  },
};

/**
 * A quiet full-width film band: muted loop, plays only while on screen, one small pause button.
 * Nothing autoplays with reduced motion or data saver. Mirrored in ghl/src/mercury.js (data-filmband).
 */
export function FilmBand({
  title = "Öösel, vihmas ja lumes.",
  text = "Teed ei vali, millal auto seisma jääb. Meie tuleme kohale siis, kui vaja.",
  film = "brand",
  id = "filmband-title",
  hero = false,
}: {
  /** hero: first section of the home page (h1, full screen, live Tallinn clock) */
  hero?: boolean;
  title?: string;
  text?: string;
  film?: keyof typeof FILMS;
  id?: string;
}) {
  const FILM = FILMS[film];
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => (hero && rootRef.current ? initHeroClock(rootRef.current) : undefined), [hero]);
  const ref = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const w = window.innerWidth;
    v.src = w < 768 ? FILM.mobile : w * (window.devicePixelRatio || 1) > 1100 ? FILM.desktop : FILM.tablet;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || nav.connection?.saveData) {
      userPaused.current = true;
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) v.pause();
      else if (!userPaused.current) v.play().catch(() => {});
    }, { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, [FILM]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  };

  const pause = (
    <button
      type="button"
      data-filmband-toggle
      onClick={toggle}
      aria-label={playing ? "Peata video" : "Mängi video"}
      className="inline-flex size-14 flex-none items-center justify-center rounded-full border border-bone/30 bg-ink/30 text-bone backdrop-blur transition-colors hover:border-bone/70"
    >
      <svg aria-hidden viewBox="0 0 12 12" className="size-3.5" fill="currentColor">
        {playing ? (
          <>
            <rect x="2" y="1" width="3" height="10" />
            <rect x="7" y="1" width="3" height="10" />
          </>
        ) : (
          <path d="M3 1l8 5-8 5z" />
        )}
      </svg>
    </button>
  );

  return (
    <section
      ref={rootRef}
      data-filmband
      data-film-hero={hero ? "" : undefined}
      aria-labelledby={id}
      className="relative isolate overflow-hidden bg-ink"
    >
      <div className={hero ? "relative h-[100svh] min-h-[620px]" : "relative h-[82svh] min-h-[520px] md:h-[min(90svh,56.25vw)]"}>
        <picture className="absolute inset-0 -z-20">
          <source media="(max-width: 767px)" srcSet={FILM.posterMobile} />
          <img src={FILM.poster} alt="" loading={hero ? "eager" : "lazy"} fetchPriority={hero ? "high" : undefined} className="size-full object-cover" />
        </picture>
        <video
          ref={ref}
          data-filmband-video
          data-src-desktop={FILM.desktop}
          data-src-tablet={FILM.tablet}
          data-src-mobile={FILM.mobile}
          muted
          loop
          playsInline
          preload="none"
          aria-label={FILM.alt}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="absolute inset-0 -z-10 size-full object-cover"
        />
        <div aria-hidden className={`absolute inset-0 -z-10 bg-gradient-to-t from-ink ${hero ? "via-ink/35 to-ink/55" : "via-ink/20 to-ink/60"}`} />

        {hero ? (
          <div className="wrap flex h-full flex-col justify-end pb-10 pt-[var(--header-h)] md:pb-14">
            <p className="flex items-center gap-3 text-sm font-semibold text-bone/85">
              <span className="beacon size-2 rounded-full bg-amber" aria-hidden />
              Ööpäev läbi, ka pühadel
            </p>
            <h1 id={id} className="display mt-5 max-w-[15ch] text-[clamp(2.7rem,10vw,3.6rem)] [text-shadow:0_2px_40px_rgb(0_0_0/0.45)] sm:text-[clamp(3.4rem,8vw,4.8rem)] lg:text-[clamp(4.2rem,6.4vw,6.8rem)]">
              {title}
            </h1>
            <p className="mt-5 max-w-[34rem] text-[1.05rem] leading-relaxed text-bone/85 text-pretty lg:text-lg">{text}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <CallButton size="lg" className="w-full xs:w-auto" label={`Helista ${site.phone.display}`} />
              <LinkButton href="/kontakt#paring" variant="secondary" size="lg" className="w-full xs:w-auto">
                Küsi hinda <Arrow />
              </LinkButton>
              <span className="hidden sm:inline-flex">{pause}</span>
            </div>
            <p className="mt-8 flex items-center gap-2.5 text-sm text-bone/70">
              <span className="hero-live-dot" aria-hidden />
              <span data-clock>Tallinn ja kogu Eesti.</span>
            </p>
          </div>
        ) : (
          <div className="wrap flex h-full flex-col justify-end pb-12 md:pb-20">
            <h2 id={id} className="display max-w-[14ch] text-[clamp(2.6rem,7vw,6.4rem)] [text-shadow:0_2px_40px_rgb(0_0_0/0.4)]">
              {title}
            </h2>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
              <p className="max-w-md text-lg leading-relaxed text-bone/85 text-pretty">{text}</p>
              <div className="flex items-center gap-3">
                <CallButton size="lg" label={`Helista ${site.phone.display}`} />
                {pause}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

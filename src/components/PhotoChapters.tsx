"use client";

/* eslint-disable @next/next/no-img-element -- plain <img> keeps the markup portable to the static GHL export */
import { useEffect, useRef, useState } from "react";
import { process } from "@/content/general";
import { photos } from "@/content/fleet";

/**
 * The process in four steps, told with our own photos.
 * Desktop: the text scrolls on the left while the sticky frame on the right cross-fades to the matching photo,
 * which slowly pushes in. Mobile: each step carries its own photo.
 * Mirrored in ghl/src/mercury.js (data-chapters).
 */
export function PhotoChapters() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.index))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div data-chapters className="grid gap-16 lg:grid-cols-12 lg:gap-12">
      <ol className="lg:col-span-5">
        {process.map((p, i) => {
          const ph = photos[p.photo];
          return (
            <li
              key={p.step}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-index={i}
              className="flex flex-col justify-center py-10 first:pt-0 lg:min-h-[78svh] lg:py-0"
            >
              <figure className="relative mb-8 aspect-[4/3] overflow-hidden bg-carbon lg:hidden">
                <img src={ph.srcSm} alt={ph.alt} loading="lazy" decoding="async" className="size-full object-cover" />
              </figure>
              <div data-chapter-text className={`transition-opacity duration-500 lg:opacity-30 ${active === i ? "lg:!opacity-100" : ""}`}>
                <p className="flex items-baseline gap-4 text-steel">
                  <span className="display text-4xl text-signal">{i + 1}.</span>
                  <span className="text-sm font-semibold">{p.meta}</span>
                </p>
                <h3 className="display mt-4 text-[clamp(2.2rem,4.6vw,3.8rem)]">{p.title}</h3>
                <p className="mt-5 max-w-md text-lg leading-relaxed text-bone-dim text-pretty">{p.text}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="hidden lg:col-span-7 lg:block">
        <div className="sticky top-[calc(var(--header-h)+2rem)] h-[calc(100svh-var(--header-h)-4rem)]">
          <figure data-tilt="3" className="relative h-full overflow-hidden bg-carbon">
            {process.map((p, i) => {
              const ph = photos[p.photo];
              return (
                <div
                  key={p.step}
                  data-sticky-photo
                  aria-hidden={active !== i}
                  className={`absolute inset-0 transition-opacity duration-[1200ms] ${active === i ? "opacity-100" : "opacity-0"}`}
                >
                  <img
                    src={ph.src}
                    srcSet={`${ph.srcSm} 960w, ${ph.src} 1920w`}
                    sizes="58vw"
                    alt={ph.alt}
                    loading={i === 0 ? "eager" : "lazy"}
                    decoding="async"
                    className={`size-full object-cover ${active === i ? "kenburns" : ""}`}
                  />
                </div>
              );
            })}
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
            <span aria-hidden className="absolute bottom-6 left-6 flex gap-1.5">
              {process.map((p, i) => (
                <span key={p.step} data-bar className={`h-1 w-10 transition-colors duration-500 ${i === active ? "bg-signal" : "bg-bone/25"}`} />
              ))}
            </span>
          </figure>
        </div>
      </div>
    </div>
  );
}

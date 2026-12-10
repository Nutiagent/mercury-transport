"use client";

/* eslint-disable @next/next/no-img-element -- plain <img> keeps the markup portable to the static GHL export */
import { useEffect, useRef } from "react";
import { site } from "@/config/site";
import { initOrbitHero } from "@/lib/orbitHero";
import { Arrow, LinkButton } from "./Button";
import { CallButton } from "./CallButton";

/**
 * Home hero: scrolling turns the camera around our red Volvo (a Higgsfield film made from the owner's photo).
 * Logic in src/lib/orbitHero.ts, shared with the GHL runtime (data-orbit).
 */
export const ORBIT = {
  desktop: "https://d2ol7oe51mr4n9.cloudfront.net/user_3L8xmOQBdzRxWsRqOEqpgzXu4vs/4aaa817c-84c5-487c-a380-c78af4f84bfd.mp4",
  mobile: "https://d2ol7oe51mr4n9.cloudfront.net/user_3L8xmOQBdzRxWsRqOEqpgzXu4vs/080be9a0-4c81-40af-b88c-6818f1f181f7.mp4",
  poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_3L8xmOQBdzRxWsRqOEqpgzXu4vs/e137785f-bf9f-41fe-a34c-637880f3a693.jpg",
  /** 96 frames (12 fps) cut into 4 sheets of 4×6 frames, 720×406 each: used on phones and tablets */
  sprites: [
    "https://d2ol7oe51mr4n9.cloudfront.net/user_3L8xmOQBdzRxWsRqOEqpgzXu4vs/216199d1-958f-4f3e-9be0-95dd5df01a47.jpg",
    "https://d2ol7oe51mr4n9.cloudfront.net/user_3L8xmOQBdzRxWsRqOEqpgzXu4vs/99e974d1-12c3-4ef4-a4d9-978de60d096a.jpg",
    "https://d2ol7oe51mr4n9.cloudfront.net/user_3L8xmOQBdzRxWsRqOEqpgzXu4vs/ba7f3216-898c-4d31-ad66-b02bb0d3b705.jpg",
    "https://d2ol7oe51mr4n9.cloudfront.net/user_3L8xmOQBdzRxWsRqOEqpgzXu4vs/0c4782c5-f96b-45b2-b8b7-6b05dc251a07.jpg",
  ],
  posterSm: "https://d2ol7oe51mr4n9.cloudfront.net/user_3L8xmOQBdzRxWsRqOEqpgzXu4vs/3c3594ec-feb8-449f-a635-b75119b058c5.jpg",
};

export function OrbitHero() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? initOrbitHero(ref.current) : undefined), []);

  return (
    <section
      ref={ref}
      data-orbit
      data-sprites={ORBIT.sprites.join(",")}
      data-sprite-cols="4"
      data-sprite-rows="6"
      data-frame-w="720"
      data-frame-h="406"
      aria-labelledby="hero-title" className="orbit relative bg-ink">
      <div className="orbit-stage sticky top-0 isolate h-[100svh] overflow-hidden">
        <div aria-hidden className="orbit-frame absolute">
          <img
            src={ORBIT.poster}
            srcSet={`${ORBIT.posterSm} 960w, ${ORBIT.poster} 1600w`}
            sizes="(min-width: 1024px) 82vw, 170vw"
            alt=""
            fetchPriority="high"
            decoding="async"
            className="orbit-poster absolute inset-0 size-full object-cover"
          />
          <video
            data-orbit-video
            data-src-desktop={ORBIT.desktop}
            data-src-mobile={ORBIT.mobile}
            muted
            playsInline
            preload="none"
            tabIndex={-1}
            className="orbit-video absolute inset-0 size-full object-cover"
          />
          <canvas data-orbit-canvas hidden className="orbit-video absolute inset-0 size-full object-cover" />
        </div>
        <div aria-hidden className="orbit-shade absolute inset-0" />

        <div className="wrap relative flex h-full flex-col justify-end pb-10 pt-[var(--header-h)] lg:justify-center lg:pb-0">
          {/* step 1: the pitch */}
          <div data-orbit-step data-from="0" data-to="0.3" className="orbit-step is-on relative z-10 max-w-[36rem]">
            <p className="flex items-center gap-3 text-sm font-semibold text-bone/80">
              <span className="beacon size-2 rounded-full bg-amber" aria-hidden />
              Ööpäev läbi, ka pühadel
            </p>
            <h1 id="hero-title" className="display mt-5 text-[clamp(2.5rem,10.5vw,3.4rem)] sm:text-[clamp(3.4rem,8vw,4.8rem)] lg:text-[clamp(4.2rem,6vw,6.2rem)]">
              Puksiirabi ja veod üle Eesti
            </h1>
            <p className="mt-5 max-w-[30rem] text-[1.02rem] leading-relaxed text-bone/80 text-pretty lg:text-lg">
              Auto jäi seisma, ostsid uue sõiduki või on vaja minikopp objektile viia? Helista ja ütle, kus oled.
            </p>
            <div className="mt-7 grid gap-3 xs:flex xs:flex-wrap">
              <CallButton size="lg" className="w-full xs:w-auto" label={`Helista ${site.phone.display}`} />
              <LinkButton href="/kontakt#paring" variant="secondary" size="lg" className="w-full xs:w-auto">
                Küsi hinda <Arrow />
              </LinkButton>
            </div>
          </div>

          {/* step 2 and 3: what the truck does, while it turns */}
          <div data-orbit-step data-from="0.36" data-to="0.64" aria-hidden="true" className="orbit-step orbit-caption absolute z-10 max-w-[26rem]">
            <p className="display text-[clamp(2rem,6vw,3.6rem)]">Kraana tõstab ka kraavist.</p>
            <p className="mt-4 text-bone/80 text-pretty lg:text-lg">Hüdrauliline kraana kabiini taga ulatub sinna, kuhu tavaline puksiir ei pääse.</p>
          </div>
          <div data-orbit-step data-from="0.7" data-to="1" aria-hidden="true" className="orbit-step orbit-caption absolute z-10 max-w-[26rem]">
            <p className="display text-[clamp(2rem,6vw,3.6rem)]">Pikk platvorm, kindel kinnitus.</p>
            <p className="mt-4 text-bone/80 text-pretty lg:text-lg">
              Sõiduauto, maastur või väike kaubik. Veos on kindlustatud. <span className="text-bone">{site.phone.display}</span>
            </p>
          </div>
        </div>

        <span aria-hidden className="orbit-hint absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-xs font-semibold text-steel-2 lg:block">
          Keri, et autot pöörata
        </span>
      </div>
    </section>
  );
}

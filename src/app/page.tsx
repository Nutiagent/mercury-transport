import Link from "next/link";
import Image from "next/image";
import { HomeHero } from "@/components/HomeHero";
import { PhotoChapters } from "@/components/PhotoChapters";
import { ServiceSelector } from "@/components/ServiceSelector";
import { Faq } from "@/components/Faq";
import { CtaBand } from "@/components/CtaBand";
import { FilmBand } from "@/components/FilmBand";
import { Truck3D } from "@/components/Truck3D";
import { ReachMap } from "@/components/ReachMap";
import { FleetShowcase } from "@/components/FleetShowcase";
import { SectionLabel } from "@/components/SectionLabel";
import { CallButton } from "@/components/CallButton";
import { Arrow } from "@/components/Button";
import { JsonLd } from "@/components/JsonLd";
import { generalFaqs } from "@/content/general";
import { site } from "@/config/site";
import { photos } from "@/content/fleet";
import { faqJsonLd } from "@/lib/structured-data";

export default function HomePage() {
  return (
    <>
      <HomeHero />

      {/* Statement */}
      <section aria-label="Mercury lühidalt" className="relative border-b border-line bg-ink py-20 md:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-12">
          <p className="display text-[clamp(2rem,5.2vw,4.6rem)] leading-[0.98] text-pretty lg:col-span-10">
            Puksiirauto, platvormautod ja haagised. <span className="text-steel-2">Üks number, mis vastab ka öösel.</span>
          </p>
          <dl className="grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4 lg:col-span-12">
            {[
              ["Tööaeg", "24/7"],
              ["Piirkond", "Kogu Eesti"],
              ["Tegutseme alates", String(site.foundedYear)],
              ["Veos", "Kindlustatud"],
            ].map(([k, v]) => (
              <div key={k} className="bg-ink p-5 sm:p-6">
                <dt className="label text-steel">{k}</dt>
                <dd className="display mt-3 text-[clamp(1.2rem,5.2vw,1.4rem)] sm:text-[1.75rem] lg:text-[clamp(1.5rem,2.2vw,2.1rem)]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Service overview + selector */}
      <section id="teenused" aria-labelledby="services-title" className="relative bg-ink py-24 md:py-32">
        <div className="wrap">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <SectionLabel>Teenused</SectionLabel>
              <h2 id="services-title" className="display mt-6 text-[clamp(2.4rem,6vw,4.8rem)]">
                Mis vajab vedamist?
              </h2>
            </div>
            <p className="max-w-md text-lg leading-relaxed text-bone-dim text-pretty lg:col-span-5 lg:justify-self-end">
              Rikkis auto, ostetud sõiduk, minikopp või muu mahukas veos. Vali teenus ja vaata, kuidas saame aidata.
            </p>
          </div>
          <div className="mt-14 md:mt-20">
            <ServiceSelector />
          </div>
        </div>
      </section>

      {/* Film band: night recovery, plays only while on screen */}
      <FilmBand
        title="Jäid öösel teele seisma?"
        text="Helista otse. Ütle, kus oled ja mis juhtus. Ülejäänu lahendame meie, ka vihmas ja lumes."
      />

      {/* Process in four steps, with our own photos */}
      <section aria-labelledby="process-title" className="relative border-y border-line bg-carbon py-24 md:py-32">
        <div className="wrap">
          <div className="grid gap-6 md:grid-cols-12">
            <div className="md:col-span-6">
              <SectionLabel>Kuidas vedu käib</SectionLabel>
              <h2 id="process-title" className="display mt-6 text-[clamp(2.4rem,5.4vw,4.4rem)]">
                Kõnest kuni sihtkohani
              </h2>
            </div>
            <p className="max-w-md self-end text-lg leading-relaxed text-bone-dim text-pretty md:col-span-5 md:col-start-8">
              Hinna lepime kokku enne väljasõitu. Laadime hoolikalt ja veos on kindlustatud.
            </p>
          </div>
          <div className="mt-16 md:mt-24">
            <PhotoChapters />
          </div>
        </div>
      </section>

      {/* Company introduction — full-bleed editorial image */}
      <section aria-labelledby="about-title" className="relative isolate overflow-hidden bg-ink">
        <div className="relative h-[70svh] min-h-[480px] w-full md:h-[88svh]">
          <Image
            src={photos.lineup.src}
            alt={photos.lineup.alt}
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-ink/40" />
          <div className="absolute inset-x-0 bottom-0">
            <div className="wrap pb-12 md:pb-20">
              <SectionLabel className="text-bone/80">
                Ettevõttest
              </SectionLabel>
              <h2 id="about-title" className="display mt-6 max-w-[14ch] text-[clamp(2.6rem,7vw,6.4rem)]">
                Teel alates {site.foundedYear}. aastast.
              </h2>
            </div>
          </div>
        </div>
        <div className="wrap grid gap-12 pb-24 pt-4 md:pb-32 lg:grid-cols-12">
          <div className="space-y-5 text-lg leading-relaxed text-bone-dim text-pretty lg:col-span-6">
            <p>
              Mercury Transport on Tallinnas tegutsev puksiirabi- ja veoettevõte. Aitame inimesi ja ettevõtteid, kelle sõiduk
              on jäänud teele seisma, ning veame autosid, ehitustehnikat ja muid veoseid üle kogu Eesti.
            </p>
            <p>Kõik veetavad sõidukid ja ehitustehnika on kaetud veoseveo vastutuskindlustusega.</p>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <dl className="divide-y divide-line border-y border-line">
              {[
                ["Ärinimi", site.legalName],
                ["Registrikood", site.registryCode],
                ["Asukoht", "Tallinn, Eesti"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-4">
                  <dt className="label pt-1 text-steel">{k}</dt>
                  <dd className="text-right font-mono text-sm">{v}</dd>
                </div>
              ))}
            </dl>
            <Link
              href="/ettevottest"
              className="group/btn mt-8 inline-flex min-h-12 items-center gap-2 font-semibold underline decoration-line underline-offset-8 hover:decoration-signal"
            >
              Loe ettevõttest <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <FleetShowcase />

      <Truck3D />

      <ReachMap />

      {/* FAQ */}

      <section aria-labelledby="faq-title" className="border-t border-line bg-carbon py-24 md:py-32">
        <div className="wrap grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionLabel>KKK</SectionLabel>
            <h2 id="faq-title" className="display mt-6 text-[clamp(2.4rem,5vw,4rem)]">
              Korduma kippuvad küsimused
            </h2>
            <div className="mt-8">
              <CallButton size="md" variant="secondary" label="Küsi telefonis" />
            </div>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <Faq items={generalFaqs} />
          </div>
        </div>
      </section>

      <CtaBand image={photos.manTgx.src} />
      <JsonLd data={faqJsonLd(generalFaqs)} />
    </>
  );
}

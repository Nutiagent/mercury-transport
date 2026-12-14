import { PhotoChapters } from "@/components/PhotoChapters";
import { Faq } from "@/components/Faq";
import { CtaBand } from "@/components/CtaBand";
import { FilmBand } from "@/components/FilmBand";
import { ReachMap } from "@/components/ReachMap";
import { FleetShowcase } from "@/components/FleetShowcase";
import { SectionLabel } from "@/components/SectionLabel";
import { CallButton } from "@/components/CallButton";
import { JsonLd } from "@/components/JsonLd";
import { generalFaqs } from "@/content/general";
import { photos } from "@/content/fleet";
import { faqJsonLd } from "@/lib/structured-data";

export default function HomePage() {
  return (
    <>
      {/* Hero: the brand film, plays at once (first version of the site) */}
      <FilmBand
        hero
        id="hero-title"
        title="Puksiirabi ja veod üle Eesti"
        text="Auto jäi seisma, ostsid uue sõiduki või on vaja minikopp objektile viia? Meil on kraanaga puksiirauto, platvormautod ja haagised. Helista ja ütle, kus oled."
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

      <FleetShowcase />

      {/* Our own Volvo at night (Higgsfield clip made from the owner's photo) */}
      <FilmBand
        film="volvo"
        id="volvo-film-title"
        title="Kraavis või metsateel?"
        text="Kraanaga Volvo tõstab auto välja ka sealt, kuhu tavaline puksiir ei ulatu. Ka öösel ja udus."
      />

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

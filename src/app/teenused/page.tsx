import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";

import { photos } from "@/content/fleet";
import { CtaBand } from "@/components/CtaBand";
import { CallButton } from "@/components/CallButton";
import { JsonLd } from "@/components/JsonLd";
import { ServiceSelector } from "@/components/ServiceSelector";
import { breadcrumbJsonLd } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: "Teenused",
  description:
    "Puksiirabi 24/7, sõidukite transport, ehitustehnika vedu ja muud haagisveod üle Eesti. Vaata teenuseid ja küsi pakkumist.",
  alternates: { canonical: "/teenused" },
};

export default function ServicesPage() {
  return (
    <>
      <PageHeader
        label="Teenused"
        title={
          <>
            Iga veos. <br className="hidden sm:block" />
            Õige lahendus.
          </>
        }
        lead="Ööpäevaringsest puksiirabist planeeritud ehitustehnika veoni. Kõik veetavad sõidukid ja tehnika on kaetud veoseveo vastutuskindlustusega."
        crumbs={[{ href: "/teenused", label: "Teenused" }]}
        aside={<CallButton size="lg" label="Kiire abi" showNumber />}
        image={photos.lineup.src}
        imageAlt={photos.lineup.alt}
      />

      <section id="vali" aria-labelledby="services-title" className="relative bg-ink py-20 md:py-28">
        <div className="wrap">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <h2 id="services-title" className="display text-[clamp(2.4rem,6vw,4.8rem)] lg:col-span-7">
              Mis vajab vedamist?
            </h2>
            <p className="max-w-md text-lg leading-relaxed text-bone-dim text-pretty lg:col-span-5 lg:justify-self-end">
              Rikkis auto, ostetud sõiduk, minikopp või muu mahukas veos. Vali teenus ja vaata, kuidas saame aidata.
            </p>
          </div>
          <div className="mt-12 md:mt-16">
            <ServiceSelector />
          </div>
        </div>
      </section>

      <CtaBand />
      <JsonLd data={breadcrumbJsonLd([{ name: "Avaleht", path: "/" }, { name: "Teenused", path: "/teenused" }])} />
    </>
  );
}

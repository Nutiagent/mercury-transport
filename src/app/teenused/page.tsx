import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import Image from "next/image";

import { photos, servicePhoto } from "@/content/fleet";
import { CtaBand } from "@/components/CtaBand";
import { CallButton } from "@/components/CallButton";
import { Arrow } from "@/components/Button";
import { JsonLd } from "@/components/JsonLd";
import { services } from "@/content/services";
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

      <section aria-label="Teenuste nimekiri" className="bg-ink">
        <ul className="wrap divide-y divide-line">
          {services.map((s, i) => (
            <li key={s.slug}>
              <Link
                href={`/teenused/${s.slug}`}
                className="group grid gap-8 py-14 md:grid-cols-12 md:items-center md:gap-10 md:py-20"
              >
                <div className={`md:col-span-6 ${i % 2 ? "md:order-2 md:col-start-7" : ""}`}>
                  <div className="relative aspect-[16/10] overflow-hidden border border-line">
                    <Image
                      src={servicePhoto[s.slug].src}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 50vw, 100vw"
                      className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
                    />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
                  </div>
                </div>
                <div className={`md:col-span-5 ${i % 2 ? "md:order-1 md:col-start-1" : "md:col-start-8"}`}>
                  <p className="label flex items-center gap-3 text-steel">
                    {s.urgent && (
                      <span className="flex items-center gap-1.5 text-amber">
                        <span aria-hidden className="beacon size-1.5 rounded-full bg-amber" /> 24/7
                      </span>
                    )}
                  </p>
                  <h2 className="display mt-4 text-[clamp(2rem,4.4vw,3.4rem)] transition-colors group-hover:text-signal">
                    {s.title}
                  </h2>
                  <p className="mt-5 max-w-md text-lg leading-relaxed text-bone-dim text-pretty">{s.summary}</p>
                  <span className="group/btn mt-8 inline-flex min-h-12 items-center gap-2 font-semibold underline decoration-line underline-offset-8 group-hover:decoration-signal">
                    Vaata teenust <Arrow />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="prices-title" className="border-t border-line bg-carbon py-20 md:py-28">
        <div className="wrap grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="prices-title" className="display text-[clamp(2.2rem,5vw,3.8rem)]">
              Hinnad
            </h2>
            <p className="mt-5 max-w-sm text-lg leading-relaxed text-bone-dim text-pretty">
              Hind koosneb läbitud kilomeetritest ja tööajast. Täpse summa ütleme enne, kui midagi kinnitad.
            </p>
          </div>
          <dl className="grid gap-px self-start border border-line bg-line sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
            {[
              ["Suured autod", "1,5 € / km", "+ 50 € / tund"],
              ["Väike treiler", "1,2 € / km", "+ 40 € / tund"],
            ].map(([name, km, hour]) => (
              <div key={name} className="bg-ink p-6 md:p-8">
                <dt className="label text-steel">{name}</dt>
                <dd className="mt-4">
                  <span className="display block text-[clamp(2rem,4vw,3rem)]">{km}</span>
                  <span className="mt-1 block text-xl text-bone-dim">{hour}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <CtaBand />
      <JsonLd data={breadcrumbJsonLd([{ name: "Avaleht", path: "/" }, { name: "Teenused", path: "/teenused" }])} />
    </>
  );
}

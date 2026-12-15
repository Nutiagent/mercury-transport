import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import Image from "next/image";

import { photos, servicePhoto } from "@/content/fleet";
import { CtaBand } from "@/components/CtaBand";
import { CallButton } from "@/components/CallButton";
import { Arrow, LinkButton } from "@/components/Button";
import { Faq } from "@/components/Faq";
import { ServiceHashOpen } from "@/components/ServiceHashOpen";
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
            <li key={s.slug} id={s.slug} className="scroll-mt-24">
              <div className="group grid gap-8 py-14 md:grid-cols-12 md:items-start md:gap-10 md:py-20">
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
                <div className={`md:col-span-5 md:self-center ${i % 2 ? "md:order-1 md:col-start-1" : "md:col-start-8"}`}>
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

                  {/* Service details open in place (the site has no separate service pages) */}
                  <details data-service-details className="group/svc mt-8">
                    <summary className="inline-flex min-h-12 cursor-pointer list-none items-center gap-2 font-semibold underline decoration-line underline-offset-8 hover:decoration-signal">
                      <span className="group-open/svc:hidden">Vaata teenust</span>
                      <span className="hidden group-open/svc:inline">Sulge</span>
                      <span aria-hidden className="transition-transform duration-300 group-open/svc:rotate-90">
                        <Arrow />
                      </span>
                    </summary>
                    <div className="mt-6 space-y-8 border-t border-line pt-6">
                      <div className="space-y-4 leading-relaxed text-bone-dim text-pretty">
                        <p className="text-bone">{s.lead}</p>
                        {s.body.map((t) => (
                          <p key={t}>{t}</p>
                        ))}
                      </div>
                      <div>
                        <h3 className="label text-steel">Sobib näiteks</h3>
                        <ul className="mt-3 grid gap-px border border-line bg-line sm:grid-cols-2">
                          {s.examples.map((ex) => (
                            <li key={ex} className="flex min-h-12 items-center gap-3 bg-ink px-4 py-2 text-sm">
                              <span aria-hidden className="size-1.5 shrink-0 bg-signal" />
                              {ex}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <dl className="border-t border-line">
                        {s.practical.map((pr) => (
                          <div key={pr.label} className="grid gap-1 border-b border-line py-3 sm:grid-cols-3 sm:gap-4">
                            <dt className="label pt-0.5 text-steel">{pr.label}</dt>
                            <dd className="text-sm leading-relaxed sm:col-span-2">{pr.text}</dd>
                          </div>
                        ))}
                      </dl>
                      <div>
                        <h3 className="label text-steel">Korduma kippuvad küsimused</h3>
                        <div className="mt-2">
                          <Faq items={s.faqs} />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <LinkButton href={`/kontakt?teenus=${s.slug}#paring`}>
                          Küsi pakkumist <Arrow />
                        </LinkButton>
                        <CallButton variant="secondary" label="Helista" />
                      </div>
                    </div>
                  </details>
                </div>
              </div>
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

      <ServiceHashOpen />
      <CtaBand />
      <JsonLd data={breadcrumbJsonLd([{ name: "Avaleht", path: "/" }, { name: "Teenused", path: "/teenused" }])} />
    </>
  );
}

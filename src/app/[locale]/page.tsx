import { ArrowRight, Bot, Calendar, Gauge, Target, Upload } from "lucide-react";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BandBadge } from "@/components/dashboard/band-badge";
import { Controls } from "@/components/dashboard/controls";
import { Skyline } from "@/components/landing/skyline";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { curvesFor, MOCK_AS_OF, MOCK_EMPLOYEES } from "@/lib/mock/company";
import { addDays, bandOf, requiredSaudiHires, rollingAverage, snapshot } from "@/lib/nitaqat/nitaqatCalculator";

const SERVICES = [
  ["simulator", Gauge],
  ["roster", Upload],
  ["professions", Target],
  ["calendar", Calendar],
  ["copilot", Bot],
] as const;

const enter = (delay: number) => ({ animation: `rise 700ms ${delay}ms ease-out both` });

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("landing");
  const nav = await getTranslations("nav");

  const curves = curvesFor("construction");
  const today = rollingAverage(MOCK_EMPLOYEES, MOCK_AS_OF);
  const stats = [
    [t("ratio"), <span key="r" dir="ltr">{today.ratio.toFixed(2)}%</span>],
    [t("band"), <BandBadge key="b" band={bandOf(today, curves)} />],
    [t("employees"), snapshot(MOCK_EMPLOYEES, MOCK_AS_OF).headcount],
    [
      t("needed"),
      requiredSaudiHires({
        employees: MOCK_EMPLOYEES,
        curves,
        hireDate: MOCK_AS_OF,
        targetDate: addDays(MOCK_AS_OF, 26 * 7),
        targetBand: "highGreen",
      }),
    ],
  ] as const;

  const cta = (
    <Link
      href="/simulator"
      className="group inline-flex h-12 items-center gap-2 rounded-full bg-emerald-400 px-6 font-semibold text-emerald-950 transition hover:bg-emerald-300 active:scale-95"
    >
      {t("open")}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
    </Link>
  );

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
          <p className="me-auto flex items-center gap-3 font-semibold">
            <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Gauge className="size-4" />
            </span>
            <span className="max-sm:sr-only">{nav("brand")}</span>
          </p>
          <Controls />
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-gradient-to-b from-[#062a1d] to-[#0d6b45] text-white">
          <div aria-hidden className="absolute -end-24 -top-24 size-96 rounded-full bg-emerald-300/10 blur-3xl animate-[float_9s_ease-in-out_infinite]" />
          <div className="relative mx-auto max-w-6xl px-4 pt-16 text-center md:pt-24">
            <p className="text-sm font-medium text-emerald-300" style={enter(0)}>
              {t("kicker")}
            </p>
            <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold text-balance md:text-6xl" style={enter(100)}>
              {t("title")}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-balance text-emerald-50/90" style={enter(200)}>
              {t("lead")}
            </p>
            <div className="mt-8" style={enter(300)}>
              {cta}
            </div>
          </div>
          <div className="mt-6 text-emerald-200">
            <Skyline />
          </div>
        </section>

        <section className="relative z-10 mx-auto -mt-8 max-w-5xl px-4" aria-label={t("stats")}>
          <div className="rounded-2xl border bg-card p-6 shadow-xl" style={enter(400)}>
            <p className="mb-4 text-sm text-muted-foreground">{t("stats")}</p>
            <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {stats.map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse justify-end gap-1">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="flex h-10 items-center text-3xl font-bold">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20">
          <div className="reveal text-center">
            <h2 className="text-3xl font-bold">{t("services")}</h2>
            <p className="mt-2 text-muted-foreground">{t("servicesLead")}</p>
          </div>
          <ul className="mt-10 flex flex-wrap justify-center gap-4">
            {SERVICES.map(([key, Icon]) => {
              const live = key === "simulator";
              const tile = (
                <>
                  <span className="grid size-12 place-items-center rounded-xl bg-primary/12 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-6" />
                  </span>
                  <span className="mt-4 block text-lg font-semibold">{nav(key)}</span>
                  <span className="mt-1 block flex-1 text-sm text-muted-foreground">{t(`d_${key}`)}</span>
                  <span className={`mt-4 text-sm font-medium ${live ? "text-primary" : "text-muted-foreground"}`}>
                    {live ? t("available") : nav("soon")}
                  </span>
                </>
              );
              const box = "flex h-full flex-col rounded-2xl border bg-card p-6";
              return (
                <li key={key} className="reveal w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.7rem)]">
                  {live ? (
                    <Link href="/simulator" className={`group ${box} transition hover:-translate-y-1 hover:border-primary hover:shadow-lg`}>
                      {tile}
                    </Link>
                  ) : (
                    <div className={box}>{tile}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="border-t bg-card">
          <div className="mx-auto max-w-6xl px-4 py-20 text-center">
            <h2 className="reveal text-3xl font-bold">{t("stepsTitle")}</h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3">
              {(["s1", "s2", "s3"] as const).map((step, i) => (
                <li key={step} className="reveal">
                  <span className="mx-auto grid size-14 place-items-center rounded-full border-2 border-primary text-xl font-bold text-primary">
                    {i + 1}
                  </span>
                  <p className="mt-4 font-medium">{t(step)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t px-4 py-8 text-center text-sm text-muted-foreground">{t("footer")}</footer>
    </div>
  );
}

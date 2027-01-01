import { ArrowRight, Bot, Calculator, Calendar, Gauge, Target, Upload } from "lucide-react";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BandBadge } from "@/components/dashboard/band-badge";
import { SiteFooter } from "@/components/dashboard/site-footer";
import { SiteHeader } from "@/components/dashboard/site-header";
import { Stepper } from "@/components/dashboard/stepper";
import { Skyline } from "@/components/landing/skyline";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { curvesFor, MOCK_AS_OF, MOCK_EMPLOYEES } from "@/lib/mock/company";
import { addDays, bandOf, requiredSaudiHires, rollingAverage, snapshot } from "@/lib/nitaqat/nitaqatCalculator";

const SERVICES = [
  ["dashboard", Gauge],
  ["roster", Upload],
  ["eosb", Calculator],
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

  const button = "inline-flex h-11 items-center gap-2 rounded-sm px-5 font-semibold transition-colors";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="bg-[#0a4d33] text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-12 pb-6 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="text-sm font-medium text-emerald-300" style={enter(0)}>
                {t("kicker")}
              </p>
              <h1 className="mt-3 text-3xl font-bold text-balance md:text-4xl md:leading-tight" style={enter(100)}>
                {t("title")}
              </h1>
              <p className="mt-4 max-w-xl text-lg text-emerald-50/90" style={enter(200)}>
                {t("lead")}
              </p>
              <div className="mt-7 flex flex-wrap gap-3" style={enter(300)}>
                <Link href="/roster" className={`${button} bg-white text-[#0a4d33] hover:bg-emerald-50`}>
                  <Upload aria-hidden className="size-4" />
                  {t("start")}
                </Link>
                <Link href="/dashboard" className={`${button} border border-white/60 hover:bg-white/10`}>
                  {t("tryDemo")}
                </Link>
              </div>
            </div>

            <div className="rounded-sm border bg-card text-card-foreground" style={enter(300)}>
              <p className="border-b px-5 py-3 text-sm font-semibold">{t("stats")}</p>
              <dl className="grid grid-cols-2 gap-px bg-border">
                {stats.map(([label, value]) => (
                  <div key={label} className="flex flex-col-reverse justify-end gap-1 bg-card p-5">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="flex h-9 items-center text-3xl font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <div className="text-emerald-200">
            <Skyline />
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 pt-12">
          <h2 className="mb-4 text-xl font-semibold">{t("stepsTitle")}</h2>
          <Stepper steps={[t("s1"), t("s2"), t("s3")]} />
        </section>

        <section id="services" className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-xl font-semibold">{t("services")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("servicesLead")}</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map(([key, Icon]) => {
              const href = key === "dashboard" || key === "roster" || key === "eosb" ? (`/${key}` as const) : null;
              return (
                <li
                  key={key}
                  className={`relative flex flex-col rounded-sm border bg-card p-5 ${href ? "group transition-colors hover:border-primary" : ""}`}
                >
                  <Icon aria-hidden className={`size-7 ${href ? "text-primary" : "text-muted-foreground"}`} />
                  <h3 className="mt-3 font-semibold">{nav(key)}</h3>
                  <p className="mt-1 flex-1 text-sm text-muted-foreground">{t(`d_${key}`)}</p>
                  {href ? (
                    // The link stretches over the whole tile.
                    <Link href={href} className="mt-4 flex items-center gap-1.5 border-t pt-3 text-sm font-semibold text-primary after:absolute after:inset-0">
                      {t("startService")}
                      <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                    </Link>
                  ) : (
                    <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">{nav("soon")}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

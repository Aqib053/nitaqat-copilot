import { ArrowRight, Bot, Calendar, ChevronRight, Gauge, Target, Upload } from "lucide-react";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BandBadge } from "@/components/dashboard/band-badge";
import { BandGauge } from "@/components/dashboard/band-gauge";
import { Controls } from "@/components/dashboard/controls";
import { HeaderNav } from "@/components/landing/header-nav";
import { Skyline } from "@/components/landing/skyline";
import { Logo, Wordmark } from "@/components/logo";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { curvesFor, MOCK_AS_OF, MOCK_EMPLOYEES } from "@/lib/mock/company";
import { addDays, bandOf, requiredSaudiHires, rollingAverage, snapshot, thresholds } from "@/lib/nitaqat/nitaqatCalculator";

const SERVICES = [
  ["dashboard", Gauge],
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
  const login = await getTranslations("login");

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
      href="/dashboard"
      className="group inline-flex h-11 items-center gap-2 rounded-md bg-white px-5 font-semibold text-[#0a4d33] transition-colors hover:bg-emerald-50"
    >
      {t("open")}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
    </Link>
  );
  const heading = "border-s-4 border-primary ps-3 text-2xl font-semibold";

  return (
    <div className="min-h-screen">
      <p className="bg-[#072f20] px-4 py-1.5 text-center text-xs text-emerald-100 md:px-8">{t("notice")}</p>
      <header className="sticky top-0 z-20 border-b bg-card">
        {/* Equal side columns keep the links centred whatever the sides hold. */}
        <div className="flex h-18 items-center justify-between gap-4 px-4 md:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <p className="flex items-center gap-3">
            <Logo className="size-10 shrink-0" />
            <Wordmark className="max-sm:hidden" />
          </p>
          <HeaderNav />
          <div className="flex items-center justify-end gap-2">
            <Controls />
            <Link href="/login" className="flex h-10 items-center rounded-md border border-primary px-4 text-sm font-semibold whitespace-nowrap text-primary transition-colors hover:bg-accent">
              {login("title")}
            </Link>
            <Link href="/dashboard" className="flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-opacity hover:opacity-90 max-md:hidden">
              {t("open")}
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="bg-[#0a4d33] text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-14 pb-6 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="text-sm font-medium text-emerald-300" style={enter(0)}>
                {t("kicker")}
              </p>
              <h1 className="mt-3 text-3xl font-bold text-balance md:text-5xl md:leading-tight" style={enter(100)}>
                {t("title")}
              </h1>
              <p className="mt-4 max-w-xl text-lg text-emerald-50/90" style={enter(200)}>
                {t("lead")}
              </p>
              <div className="mt-7" style={enter(300)}>
                {cta}
              </div>
            </div>

            <div className="rounded-lg border bg-card text-card-foreground" style={enter(300)}>
              <p className="border-b px-5 py-3 text-sm font-semibold">{t("stats")}</p>
              <dl className="grid grid-cols-2 gap-px bg-border">
                {stats.map(([label, value]) => (
                  <div key={label} className="flex flex-col-reverse justify-end gap-1 bg-card p-5">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="flex h-9 items-center text-3xl font-bold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <div className="text-emerald-200">
            <Skyline />
          </div>
        </section>

        <section id="services" className="mx-auto max-w-6xl scroll-mt-18 px-4 py-16">
          <div className="reveal">
            <h2 className={heading}>{t("services")}</h2>
            <p className="mt-2 text-muted-foreground">{t("servicesLead")}</p>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-[5fr_7fr]">
            {/* The one working service gets the large card. */}
            <Link
              href="/dashboard"
              className="reveal group flex flex-col rounded-lg bg-[#0a4d33] p-6 text-white transition-colors hover:bg-[#0c5c3d]"
            >
              <span className="flex items-center justify-between">
                <span className="grid size-12 place-items-center rounded-md bg-white/10">
                  <Gauge aria-hidden className="size-6" />
                </span>
                <span className="rounded bg-emerald-300 px-2 py-1 text-xs font-semibold text-emerald-950">{t("available")}</span>
              </span>
              <span className="mt-5 text-xl font-semibold">{nav("dashboard")}</span>
              <span className="mt-1 text-emerald-50/80">{t("d_dashboard")}</span>

              <span className="mt-6 block flex-1 content-end">
                <span className="block rounded-md bg-card p-4 text-card-foreground">
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-2xl font-bold" dir="ltr">{today.ratio.toFixed(2)}%</span>
                    <BandBadge band={bandOf(today, curves)} />
                  </span>
                  <span className="mt-2 block">
                    <BandGauge ratio={today.ratio} minimums={thresholds(today.saudiUnits + today.expatUnits, curves)} />
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">{t("stats")}</span>
                </span>
              </span>

              <span className="mt-5 flex items-center gap-2 font-semibold">
                {t("open")}
                <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
              </span>
            </Link>

            <ul className="grid gap-4 sm:grid-cols-2">
              {SERVICES.filter(([key]) => key !== "dashboard").map(([key, Icon]) => (
                <li key={key} className="reveal relative flex flex-col rounded-lg border bg-card p-6 transition-colors hover:border-primary">
                  <span className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-md bg-accent text-primary">
                      <Icon aria-hidden className="size-6" />
                    </span>
                    <span className="rounded border px-2 py-1 text-xs font-medium text-muted-foreground">
                      {key === "roster" ? t("available") : nav("soon")}
                    </span>
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">
                    {key === "roster" ? (
                      // The link stretches over the whole tile.
                      <Link href="/roster" className="after:absolute after:inset-0">{nav(key)}</Link>
                    ) : (
                      nav(key)
                    )}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">{t(`d_${key}`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how" className="scroll-mt-18 border-t bg-card">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 className={`reveal ${heading}`}>{t("stepsTitle")}</h2>
            <ol className="mt-6 flex flex-col gap-3 md:flex-row md:items-stretch">
              {(["s1", "s2", "s3"] as const).map((step, i) => (
                <li key={step} className="reveal flex flex-1 items-center gap-3">
                  <span className="flex h-full flex-1 items-center gap-4 rounded-lg border bg-background p-5">
                    <span className="text-3xl font-bold text-primary">{i + 1}</span>
                    <span className="font-medium">{t(step)}</span>
                  </span>
                  {i < 2 && <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground max-md:hidden rtl:rotate-180" />}
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="bg-[#072f20] text-emerald-100">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:justify-between">
          <div className="max-w-md space-y-3">
            <p className="flex items-center gap-3 font-semibold text-white">
              <Logo className="size-9 rounded bg-white p-0.5" />
              {nav("brand")}
            </p>
            <p className="text-sm">{t("footer")}</p>
          </div>
          <nav aria-label={t("links")} className="flex flex-col gap-2 text-sm">
            <p className="font-semibold text-white">{t("links")}</p>
            <a href="#services" className="hover:underline">{t("services")}</a>
            <a href="#how" className="hover:underline">{t("howItWorks")}</a>
            <Link href="/dashboard" className="hover:underline">{t("open")}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

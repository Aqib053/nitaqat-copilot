"use client";

import { ChevronRight, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Link } from "@/i18n/navigation";
import { curvesFor, MOCK_AS_OF, MOCK_EMPLOYEES, SECTORS, type Sector } from "@/lib/mock/company";
import {
  addDays,
  applyScenario,
  BANDS,
  bandOf,
  forecast,
  requiredSaudiHires,
  rollingAverage,
  snapshot,
  thresholds,
  type Band,
  type Snapshot,
} from "@/lib/nitaqat/nitaqatCalculator";
import { AnimatedPercent } from "./animated-percent";
import { BandBadge } from "./band-badge";
import { BandGauge } from "./band-gauge";
import { formatDate } from "./format-date";
import { ForecastChart } from "./forecast-chart";
import { Panel } from "./panel";

const EMPTY = { saudiHires: 0, expatHires: 0, saudiExits: 0, expatExits: 0 };
type Changes = typeof EMPTY;

const PRESETS: Record<string, Changes & { delayed: boolean }> = {
  hireMix: { ...EMPTY, saudiHires: 3, expatHires: 12, delayed: true },
  resign: { ...EMPTY, saudiExits: 4, delayed: false },
};
const NEXT_MONTH = "2027-01-31";
const TARGET_DATES = ["2027-03-31", "2027-06-30", "2027-09-30", "2027-12-31"];
const selectClass = "h-10 w-full rounded-md border border-input bg-card px-2 text-sm";
const label = "text-sm font-medium";

export function Simulator() {
  const t = useTranslations("simulator");
  const bands = useTranslations("bands");
  const sectors = useTranslations("sectors");
  const locale = useLocale();

  const [sector, setSector] = useState<Sector>("construction");
  const [changes, setChanges] = useState<Changes>(EMPTY);
  const [delayed, setDelayed] = useState(false);
  const [wage, setWage] = useState(4000);
  const [targetBand, setTargetBand] = useState<Band>("highGreen");
  const [targetDate, setTargetDate] = useState("2027-09-30");

  const curves = curvesFor(sector);
  const effectiveDate = delayed ? NEXT_MONTH : MOCK_AS_OF;
  const roster = applyScenario(MOCK_EMPLOYEES, { ...changes, effectiveDate, saudiWage: wage });

  const today = rollingAverage(MOCK_EMPLOYEES, MOCK_AS_OF);
  const settledDate = addDays(effectiveDate, 26 * 7);
  const after = snapshot(roster, effectiveDate);
  const settled = rollingAverage(roster, settledDate);
  const points = forecast(roster, MOCK_AS_OF, 52, curves);
  const required = requiredSaudiHires({
    employees: roster,
    curves,
    hireDate: MOCK_AS_OF,
    targetDate,
    targetBand,
    saudiWage: wage,
    maxHires: 500,
  });

  const kpi = (title: string, s: Snapshot, compare: boolean) => {
    // Round both first, so the difference matches the two numbers on screen.
    const delta = (Math.round(s.ratio * 100) - Math.round(today.ratio * 100)) / 100;
    return (
      <div className="space-y-3 p-5">
        <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-4xl font-semibold tracking-tight tabular-nums">
            <AnimatedPercent value={s.ratio} />
          </p>
          <BandBadge key={bandOf(s, curves)} band={bandOf(s, curves)} />
        </div>
        <BandGauge ratio={s.ratio} minimums={thresholds(s.saudiUnits + s.expatUnits, curves)} />
        <div className="flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
          <span>{t("units", { saudi: s.saudiUnits.toFixed(1), expat: s.expatUnits.toFixed(1) })}</span>
          {compare && (
            <span
              className={`font-medium ${delta > 0 ? "text-primary" : delta < 0 ? "text-red-600 dark:text-red-400" : ""}`}
            >
              {t("delta", { value: `\u2066${delta > 0 ? "+" : ""}${delta.toFixed(2)}\u2069` })}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-in fade-in duration-500">
      <header className="space-y-3">
        <nav aria-label={t("breadcrumb")} className="flex items-center gap-1 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-primary hover:underline">{t("home")}</Link>
          <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
          <span aria-current="page">{t("title")}</span>
        </nav>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <p role="note" className="flex items-start gap-2 rounded-md border border-s-4 border-amber-500/40 border-s-amber-500 bg-amber-500/10 px-3 py-2 text-sm">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          {t("disclaimer")}
        </p>
      </header>

      <section className="grid divide-y overflow-hidden rounded-lg border bg-card shadow-xs md:grid-cols-3 md:divide-x md:divide-y-0">
        {kpi(t("today"), today, false)}
        {kpi(t("atEffective"), after, true)}
        {kpi(t("settled", { date: formatDate(settledDate, locale) }), settled, true)}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[20rem_1fr]">
        <Panel
          title={t("whatIf")}
          action={
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setChanges(EMPTY);
                setDelayed(false);
              }}
            >
              {t("reset")}
            </Button>
          }
        >
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">{t("examples")}</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(PRESETS).map(([key, { delayed: later, ...preset }]) => (
                  <Button
                    key={key}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setChanges(preset);
                      setDelayed(later);
                    }}
                  >
                    {t(`presets.${key}`)}
                  </Button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className={label}>{t("sector")}</span>
              <select className={selectClass} value={sector} onChange={(e) => setSector(e.target.value as Sector)}>
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {sectors(s)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className={label}>{t("when")}</span>
              <select
                className={selectClass}
                value={delayed ? "next" : "now"}
                onChange={(e) => setDelayed(e.target.value === "next")}
              >
                <option value="now">{t("now")}</option>
                <option value="next">{t("nextMonth")}</option>
              </select>
            </label>

            <div className="space-y-4 border-y py-4">
              {(Object.keys(EMPTY) as (keyof Changes)[]).map((key) => (
                <div key={key} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={label}>{t(key)}</span>
                    <span className="min-w-10 rounded-md border bg-muted/50 px-2 py-0.5 text-center text-sm font-semibold tabular-nums">
                      {changes[key]}
                    </span>
                  </div>
                  <Slider
                    thumbLabel={t(key)}
                    min={0}
                    max={50}
                    value={[changes[key]]}
                    onValueChange={(v) =>
                      setChanges((c) => ({ ...c, [key]: Array.isArray(v) ? v[0] : v }))
                    }
                  />
                </div>
              ))}
            </div>

            <label className="block space-y-1.5">
              <span className={label}>{t("wage")}</span>
              <Input className="h-10" type="number" min={0} step={500} value={wage} onChange={(e) => setWage(Number(e.target.value))} />
            </label>
          </div>
        </Panel>

        <div className="min-w-0 space-y-6">
          <Panel title={t("forecast")}>
            <ForecastChart points={points} minimums={thresholds(settled.saudiUnits + settled.expatUnits, curves)} />
          </Panel>

          <Panel title={t("requiredTitle")} hint={t("requiredHint")}>
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className={label}>{t("targetBand")}</span>
                  <select className={selectClass} value={targetBand} onChange={(e) => setTargetBand(e.target.value as Band)}>
                    {BANDS.slice(1).map((b) => (
                      <option key={b} value={b}>
                        {bands(b)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className={label}>{t("targetDate")}</span>
                  <select className={selectClass} value={targetDate} onChange={(e) => setTargetDate(e.target.value)}>
                    {TARGET_DATES.map((d) => (
                      <option key={d} value={d}>
                        {formatDate(d, locale)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="rounded-md border border-s-4 border-s-primary bg-primary/8 px-4 py-3 text-lg font-semibold" aria-live="polite">
                {required === null ? t("unreachable") : t("required", { count: required })}
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

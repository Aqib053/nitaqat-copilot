"use client";

import { ChevronRight, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ForecastChart } from "./forecast-chart";

const EMPTY = { saudiHires: 0, expatHires: 0, saudiExits: 0, expatExits: 0 };
type Changes = typeof EMPTY;

const PRESETS: Record<string, Changes & { delayed: boolean }> = {
  hireMix: { ...EMPTY, saudiHires: 3, expatHires: 12, delayed: true },
  resign: { ...EMPTY, saudiExits: 4, delayed: false },
};
const NEXT_MONTH = "2027-01-31";
const TARGET_DATES = ["2027-03-31", "2027-06-30", "2027-09-30", "2027-12-31"];
const selectClass = "h-9 w-full rounded-lg border bg-card px-2";

export function Simulator() {
  const t = useTranslations("simulator");
  const bands = useTranslations("bands");
  const sectors = useTranslations("sectors");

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

  const kpi = (title: string, s: Snapshot) => (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-3xl font-bold text-start">
          <AnimatedPercent value={s.ratio} />
        </p>
        <BandBadge key={bandOf(s, curves)} band={bandOf(s, curves)} />
        <BandGauge
          ratio={s.ratio}
          minimums={thresholds(s.saudiUnits + s.expatUnits, curves)}
        />
        <p className="text-sm text-muted-foreground">
          {t("units", { saudi: s.saudiUnits.toFixed(1), expat: s.expatUnits.toFixed(1) })}
        </p>
      </CardContent>
    </Card>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-in fade-in duration-500">
      <header className="space-y-1 border-b pb-4">
        <nav aria-label={t("breadcrumb")} className="flex items-center gap-1 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-primary hover:underline">{t("home")}</Link>
          <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
          <span aria-current="page">{t("title")}</span>
        </nav>
        <h1 className="border-s-4 border-primary ps-3 text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
        <p role="note" className="flex items-start gap-2 pt-2 text-sm text-amber-700 dark:text-amber-400">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t("disclaimer")}
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        {kpi(t("today"), today)}
        {kpi(t("atEffective"), after)}
        {kpi(t("settled", { date: `\u2066${settledDate}\u2069` }), settled)}
      </section>

      <section className="grid gap-4 lg:grid-cols-[20rem_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("whatIf")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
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
            </div>

            <label className="block space-y-1">
              <span className="text-sm">{t("sector")}</span>
              <select className={selectClass} value={sector} onChange={(e) => setSector(e.target.value as Sector)}>
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {sectors(s)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-sm">{t("when")}</span>
              <select
                className={selectClass}
                value={delayed ? "next" : "now"}
                onChange={(e) => setDelayed(e.target.value === "next")}
              >
                <option value="now">{t("now")}</option>
                <option value="next">{t("nextMonth")}</option>
              </select>
            </label>

            {(Object.keys(EMPTY) as (keyof Changes)[]).map((key) => (
              <div key={key} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>{t(key)}</span>
                  <span className="font-semibold">{changes[key]}</span>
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

            <label className="block space-y-1">
              <span className="text-sm">{t("wage")}</span>
              <Input type="number" min={0} step={500} value={wage} onChange={(e) => setWage(Number(e.target.value))} />
            </label>
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t("forecast")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ForecastChart points={points} minimums={thresholds(settled.saudiUnits + settled.expatUnits, curves)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("requiredTitle")}</CardTitle>
              <p className="text-muted-foreground">{t("requiredHint")}</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-sm">{t("targetBand")}</span>
                  <select className={selectClass} value={targetBand} onChange={(e) => setTargetBand(e.target.value as Band)}>
                    {BANDS.slice(1).map((b) => (
                      <option key={b} value={b}>
                        {bands(b)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-sm">{t("targetDate")}</span>
                  <select className={selectClass} value={targetDate} onChange={(e) => setTargetDate(e.target.value)}>
                    {TARGET_DATES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="text-lg font-semibold" aria-live="polite">
                {required === null ? t("unreachable") : t("required", { count: required })}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}

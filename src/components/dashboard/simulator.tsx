"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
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
const rise = "animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-700";
const lift = "transition duration-300 hover:-translate-y-1 hover:shadow-lg";

export function Simulator() {
  const t = useTranslations("simulator");
  const bands = useTranslations("bands");
  const sectors = useTranslations("sectors");
  const steps = useTranslations("steps");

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

  const kpi = (title: string, s: Snapshot, delay: string) => (
    <div className={`${rise} ${delay}`}>
    <Card className={`h-full ${lift}`}>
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
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b3d2b] to-[#0f7a4f] p-6 text-white md:p-8 ${rise}`}>
        {/* Decorative angled accents */}
        <div aria-hidden className="absolute -top-8 end-16 h-56 w-6 -skew-x-24 bg-emerald-400/40 animate-[drift_7s_ease-in-out_infinite]" />
        <div aria-hidden className="absolute -top-4 end-32 h-56 w-3 -skew-x-24 bg-white/25 animate-[drift_9s_ease-in-out_infinite]" />
        <div className="relative space-y-3">
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="max-w-2xl text-emerald-50">{t("subtitle")}</p>
          <ol className="flex flex-wrap gap-2 pt-2">
            {(["one", "two", "three"] as const).map((step, i) => (
              <li key={step} className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm backdrop-blur">
                <span className="grid size-6 place-items-center rounded-full bg-emerald-400 font-bold text-emerald-950">
                  {i + 1}
                </span>
                {steps(step)}
              </li>
            ))}
          </ol>
        </div>
      </header>
      <p role="note" className="rounded-lg border border-amber-500/60 bg-amber-500/10 p-3 text-sm">
        {t("disclaimer")}
      </p>

      <section className="grid gap-4 md:grid-cols-3">
        {kpi(t("today"), today, "delay-100")}
        {kpi(t("atEffective"), after, "delay-200")}
        {kpi(t("settled", { date: `\u2066${settledDate}\u2069` }), settled, "delay-300")}
      </section>

      <section className={`grid gap-4 lg:grid-cols-[20rem_1fr] delay-300 ${rise}`}>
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

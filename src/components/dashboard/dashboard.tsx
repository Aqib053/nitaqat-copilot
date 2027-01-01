"use client";

import { TriangleAlert, Upload } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { quarterEnds } from "@/lib/nitaqat/quarterEnds";
import { useRoster } from "@/lib/roster/store";
import { BandBadge } from "./band-badge";
import { formatDate } from "./format-date";
import { ForecastChart } from "./forecast-chart";
import { container, PageHeader } from "./page-header";
import { Panel } from "./panel";

const EMPTY = { saudiHires: 0, expatHires: 0, saudiExits: 0, expatExits: 0 };
type Changes = typeof EMPTY;

const PRESETS: Record<string, Changes & { delayed: boolean }> = {
  hireMix: { ...EMPTY, saudiHires: 3, expatHires: 12, delayed: true },
  resign: { ...EMPTY, saudiExits: 4, delayed: false },
};
const selectClass = "h-10 w-full rounded-sm border border-input bg-card px-2 text-sm";
const inputClass = "h-10 rounded-sm bg-card";
const label = "block text-sm font-medium";
const MAX_CHANGE = 50;
const cell = "px-4 py-3 text-start max-sm:px-2";
/** Columns a phone can do without, so the band stays in view. */
const wide = "max-sm:hidden";

export function Dashboard() {
  const t = useTranslations("dashboard");
  const bands = useTranslations("bands");
  const sectors = useTranslations("sectors");
  const locale = useLocale();

  const [sector, setSector] = useState<Sector>("construction");
  const [changes, setChanges] = useState<Changes>(EMPTY);
  const [delayed, setDelayed] = useState(false);
  const [wage, setWage] = useState(4000);
  const [targetBand, setTargetBand] = useState<Band>("highGreen");
  const [quarter, setQuarter] = useState(2);

  const roster = useRoster();
  const employees = roster?.employees ?? MOCK_EMPLOYEES;
  const asOf = roster?.asOf ?? MOCK_AS_OF;
  const targetDates = quarterEnds(asOf);
  const targetDate = targetDates[quarter];

  const curves = curvesFor(sector);
  const effectiveDate = delayed ? addDays(asOf, 31) : asOf;
  const planned = applyScenario(employees, { ...changes, effectiveDate, saudiWage: wage });

  const today = rollingAverage(employees, asOf);
  const settledDate = addDays(effectiveDate, 26 * 7);
  const after = snapshot(planned, effectiveDate);
  const settled = rollingAverage(planned, settledDate);
  const points = forecast(planned, asOf, 52, curves);
  const required = requiredSaudiHires({
    employees: planned,
    curves,
    hireDate: asOf,
    targetDate,
    targetBand,
    saudiWage: wage,
    maxHires: 500,
  });

  const rows: [string, Snapshot][] = [
    [t("today"), today],
    [t("atEffective"), after],
    [t("settled", { date: formatDate(settledDate, locale) }), settled],
  ];
  // Round first, so the difference matches the two numbers on screen.
  const change = (s: Snapshot) => (Math.round(s.ratio * 100) - Math.round(today.ratio * 100)) / 100;

  const band = bandOf(today, curves);
  const minimums = thresholds(today.saudiUnits + today.expatUnits, curves);
  // Distance to losing the current band, or to leaving Red.
  const margin = today.ratio - minimums[band === "red" ? "lowGreen" : band];
  const now = snapshot(employees, asOf);
  const saudis = employees.filter((e) => e.isSaudi && e.hireDate <= asOf && (!e.endDate || e.endDate > asOf)).length;
  const summary = [
    [t("today"), <span key="v" dir="ltr">{today.ratio.toFixed(2)}%</span>],
    [t("band"), <BandBadge key="v" band={band} />],
    [t("employees"), <span key="v">{now.headcount} <span className="text-sm font-normal text-muted-foreground">{t("saudiCount", { count: saudis })}</span></span>],
    [
      band === "red" ? t("shortfall") : t("margin"),
      <span key="v" dir="ltr">{Math.abs(margin).toFixed(2)} <span className="text-sm font-normal text-muted-foreground">{t("points")}</span></span>,
    ],
  ] as const;

  return (
    <>
      <PageHeader
        title={t("title")}
        actions={
          <Link href="/roster" className="flex h-9 items-center gap-2 rounded-sm bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
            <Upload aria-hidden className="size-4" />
            {roster ? t("changeRoster") : t("upload")}
          </Link>
        }
      >
        {roster
          ? t("yourRoster", { file: roster.fileName, count: roster.employees.length, date: formatDate(asOf, locale) })
          : t("subtitle")}
      </PageHeader>

      <div className={`${container} space-y-5`}>
        <p role="note" className="flex items-start gap-2 text-sm text-muted-foreground">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          {t("disclaimer")}
        </p>

        <dl className="grid gap-px overflow-hidden rounded-sm border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {summary.map(([name, value]) => (
            <div key={name} className="bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">{name}</dt>
              <dd className="mt-1 flex h-8 items-center text-2xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid items-start gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <Panel
        title={t("whatIf")}
        action={
          <Button
            variant="link"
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
        <div className="mb-4 space-y-1.5 border-b pb-4">
          <p className="text-xs text-muted-foreground">{t("examples")}</p>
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
        <div className="grid grid-cols-2 items-end gap-3">
          <label className="col-span-2 space-y-1.5">
            <span className={label}>{t("sector")}</span>
            <select className={selectClass} value={sector} onChange={(e) => setSector(e.target.value as Sector)}>
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {sectors(s)}
                </option>
              ))}
            </select>
          </label>

          <label className="col-span-2 space-y-1.5">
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

          <label className="col-span-2 space-y-1.5">
            <span className={label}>{t("wage")}</span>
            <Input className={inputClass} type="number" min={0} step={500} value={wage} onChange={(e) => setWage(Number(e.target.value))} />
          </label>

          {(Object.keys(EMPTY) as (keyof Changes)[]).map((key) => (
            <label key={key} className="space-y-1.5">
              <span className={label}>{t(key)}</span>
              <Input
                className={inputClass}
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_CHANGE}
                value={changes[key]}
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  const n = Math.min(MAX_CHANGE, Math.max(0, Math.floor(Number(e.target.value) || 0)));
                  setChanges((c) => ({ ...c, [key]: n }));
                }}
              />
            </label>
          ))}
        </div>
      </Panel>

          <div className="min-w-0 space-y-5">
      <Panel title={t("position")} flush>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b text-muted-foreground">
              <tr>
                {["measure", "saudization", "band", "saudiUnits", "expatUnits", "change"].map((key) => (
                  <th key={key} scope="col" className={`${cell} font-medium ${["saudiUnits", "expatUnits", "change"].includes(key) ? wide : ""}`}>
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y tabular-nums" aria-live="polite">
              {rows.map(([name, row], i) => (
                <tr key={i}>
                  <th scope="row" className={`${cell} font-medium`}>{name}</th>
                  <td className={`${cell} text-lg font-semibold max-sm:text-base`}>
                    <span dir="ltr">{row.ratio.toFixed(2)}%</span>
                  </td>
                  <td className={cell}>
                    <span className="whitespace-nowrap">
                      <BandBadge band={bandOf(row, curves)} />
                    </span>
                  </td>
                  <td className={`${cell} ${wide}`}>{row.saudiUnits.toFixed(1)}</td>
                  <td className={`${cell} ${wide}`}>{row.expatUnits.toFixed(1)}</td>
                  <td className={`${cell} ${wide}`}>
                    {i === 0 ? (
                      "–"
                    ) : (
                      <span dir="ltr" className={change(row) < 0 ? "text-red-700 dark:text-red-400" : ""}>
                        {change(row) > 0 ? "+" : ""}
                        {change(row).toFixed(2)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={t("forecast")}>
        <ForecastChart points={points} minimums={thresholds(settled.saudiUnits + settled.expatUnits, curves)} />
      </Panel>

      <Panel title={t("requiredTitle")} hint={t("requiredHint")}>
        <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1.5fr]">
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
            <select className={selectClass} value={quarter} onChange={(e) => setQuarter(Number(e.target.value))}>
              {targetDates.map((d, i) => (
                <option key={d} value={i}>
                  {formatDate(d, locale)}
                </option>
              ))}
            </select>
          </label>
          <p className="flex min-h-10 items-center rounded-sm border border-primary/40 bg-primary/8 px-3 py-2 font-semibold" aria-live="polite">
            {required === null ? t("unreachable") : t("required", { count: required })}
          </p>
        </div>
      </Panel>
          </div>
        </div>
      </div>
    </>
  );
}

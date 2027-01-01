"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { endOfService, REASONS, type Reason } from "@/lib/eosb/eosb";
import { addDays } from "@/lib/nitaqat/nitaqatCalculator";
import { useRoster } from "@/lib/roster/store";
import { container, PageHeader } from "./page-header";
import { Panel } from "./panel";

const field = "h-10 w-full rounded-sm border border-input bg-card px-2 text-sm";
const label = "block text-sm font-medium";

export function EndOfService() {
  const t = useTranslations("eosb");
  const locale = useLocale();
  const roster = useRoster();

  const [wage, setWage] = useState("");
  const [hireDate, setHireDate] = useState("");
  const [lastDay, setLastDay] = useState("");
  const [reason, setReason] = useState<Reason>("employer");

  const result = endOfService({ wage: Number(wage), hireDate, lastDay, reason });
  const money = (n: number) =>
    new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { style: "currency", currency: "SAR" }).format(n);

  function pick(id: string) {
    const e = roster?.employees.find((x) => x.id === id);
    if (!e) return;
    setWage(e.monthlyWage ? String(e.monthlyWage) : "");
    setHireDate(e.hireDate);
    // The roster's end date is the first day no longer employed.
    setLastDay(e.endDate ? addDays(e.endDate, -1) : "");
  }

  const lines = result
    ? ([
        [t("service"), t("length", { years: result.fullYears, days: result.days })],
        [t("firstFive"), money(result.firstPart)],
        [t("afterFive"), money(result.laterPart)],
        [t("full"), money(result.full)],
        [t("share"), `${Math.round(result.share * 100)}%`],
      ] as const)
    : [];

  return (
    <>
      <PageHeader title={t("title")}>{t("intro")}</PageHeader>

      <div className={`${container} grid items-start gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]`}>
        <Panel title={t("details")}>
          <div className="space-y-3">
            {roster && (
              <label className="block space-y-1.5 border-b pb-4">
                <span className={label}>{t("fromRoster")}</span>
                <select className={field} defaultValue="" onChange={(e) => pick(e.target.value)}>
                  <option value="" disabled>{t("choose")}</option>
                  {roster.employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.id}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="block space-y-1.5">
              <span className={label}>{t("wage")}</span>
              <Input className="h-10 rounded-sm bg-card" type="number" min={0} inputMode="decimal" value={wage} onChange={(e) => setWage(e.target.value)} />
              <span className="block text-xs text-muted-foreground">{t("wageHint")}</span>
            </label>
            <label className="block space-y-1.5">
              <span className={label}>{t("hireDate")}</span>
              <input className={field} type="date" value={hireDate} onChange={(e) => setHireDate(e.target.value)} />
            </label>
            <label className="block space-y-1.5">
              <span className={label}>{t("lastDay")}</span>
              <input className={field} type="date" min={hireDate} value={lastDay} onChange={(e) => setLastDay(e.target.value)} />
            </label>
            <label className="block space-y-1.5">
              <span className={label}>{t("reason")}</span>
              <select className={field} value={reason} onChange={(e) => setReason(e.target.value as Reason)}>
                {REASONS.map((r) => (
                  <option key={r} value={r}>{t(`reasons.${r}`)}</option>
                ))}
              </select>
            </label>
          </div>
        </Panel>

        <Panel title={t("result")} flush>
          <div aria-live="polite">
            {result ? (
              <>
                <div className="border-b px-4 py-5">
                  <p className="text-xs text-muted-foreground">{t("payable")}</p>
                  <p className="text-3xl font-semibold tabular-nums">{money(result.payable)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{t(`rules.${reason}`)}</p>
                </div>
                <dl className="divide-y text-sm">
                  {lines.map(([name, value]) => (
                    <div key={name} className="flex justify-between gap-4 px-4 py-2.5">
                      <dt className="text-muted-foreground">{name}</dt>
                      <dd className="font-medium tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                {hireDate && lastDay && lastDay < hireDate ? t("badDates") : t("empty")}
              </p>
            )}
          </div>
          <p className="border-t bg-muted/40 px-4 py-3 text-xs text-muted-foreground">{t("disclaimer")}</p>
        </Panel>
      </div>
    </>
  );
}

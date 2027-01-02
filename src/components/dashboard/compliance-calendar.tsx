"use client";

import { CalendarCheck, Upload } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { countByWindow, DOCUMENT_TYPES, dueDocuments, WINDOWS, type Window } from "@/lib/compliance/expiry";
import { MOCK_AS_OF, MOCK_EMPLOYEES } from "@/lib/mock/company";
import type { DocumentType } from "@/lib/nitaqat/nitaqatCalculator";
import { useRoster } from "@/lib/roster/store";
import { formatDate } from "./format-date";
import { container, PageHeader } from "./page-header";
import { Panel } from "./panel";

const SHOWN = 100;
const cell = "px-4 py-3 text-start max-sm:px-2 max-sm:text-xs";
const tone: Record<Window, string> = {
  expired: "text-red-700 dark:text-red-400",
  d30: "text-amber-700 dark:text-amber-400",
  d60: "",
  d90: "",
};

export function ComplianceCalendar() {
  const t = useTranslations("calendar");
  const locale = useLocale();
  const roster = useRoster();
  const [window, setWindow] = useState<Window | null>(null);
  const [type, setType] = useState<DocumentType | "">("");

  const employees = roster?.employees ?? MOCK_EMPLOYEES;
  const asOf = roster?.asOf ?? MOCK_AS_OF;
  const all = dueDocuments(employees, asOf).filter((d) => !type || d.type === type);
  const counts = countByWindow(all);
  const rows = window ? all.filter((d) => d.window === window) : all;
  const hasDates = employees.some((e) => e.expiry);

  return (
    <>
      <PageHeader
        title={t("title")}
        actions={
          <Link href="/roster" className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
            <Upload aria-hidden className="size-4" />
            {t("upload")}
          </Link>
        }
      >
        {t(roster ? "yours" : "demo", { date: formatDate(asOf, locale) })}
      </PageHeader>

      <div className={`${container} space-y-5`}>
        {!hasDates ? (
          <div className="rounded-sm border bg-card px-4 py-12 text-center">
            <CalendarCheck aria-hidden className="mx-auto size-10 text-muted-foreground" />
            <p className="mt-3 font-semibold">{t("noDatesTitle")}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{t("noDates")}</p>
          </div>
        ) : (
          <>
            {/* Each count is also a filter. */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border bg-border lg:grid-cols-4">
              {WINDOWS.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={window === key}
                  onClick={() => setWindow(window === key ? null : key)}
                  className={`border-b-4 px-4 py-3 text-start transition-colors hover:bg-muted ${window === key ? "border-b-primary bg-muted" : "border-b-transparent bg-card"}`}
                >
                  <span className="block text-xs text-muted-foreground">{t(key)}</span>
                  <span className={`block text-3xl font-semibold tabular-nums ${counts[key] ? tone[key] : ""}`}>{counts[key]}</span>
                </button>
              ))}
            </div>

            <Panel
              flush
              title={t("list")}
              hint={t("listHint", { count: rows.length })}
              action={
                <label className="flex items-center gap-2 text-sm">
                  <span className="sr-only">{t("document")}</span>
                  <select className="h-9 rounded-sm border bg-card px-2" value={type} onChange={(e) => setType(e.target.value as DocumentType | "")}>
                    <option value="">{t("allDocuments")}</option>
                    {DOCUMENT_TYPES.map((key) => (
                      <option key={key} value={key}>{t(key)}</option>
                    ))}
                  </select>
                </label>
              }
            >
              {rows.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("none")}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b bg-muted/60 text-muted-foreground">
                      <tr>
                        {(["employee", "document", "expires", "status"] as const).map((key) => (
                          <th key={key} scope="col" className={`${cell} font-medium`}>{t(key)}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {rows.slice(0, SHOWN).map((d) => (
                        <tr key={`${d.id}-${d.type}`}>
                          <td className={`${cell} wrap-anywhere`}>{d.id}</td>
                          <td className={cell}>{t(d.type)}</td>
                          <td className={`${cell} sm:whitespace-nowrap`}>{formatDate(d.date, locale)}</td>
                          <td className={`${cell} font-medium ${tone[d.window]}`}>
                            {d.days < 0 ? t("overdue", { days: -d.days }) : t("daysLeft", { days: d.days })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {rows.length > SHOWN && <p className="border-t px-4 py-2 text-xs text-muted-foreground">{t("more", { count: rows.length - SHOWN })}</p>}
            </Panel>
          </>
        )}
      </div>
    </>
  );
}

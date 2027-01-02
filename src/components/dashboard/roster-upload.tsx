"use client";

import { Download, FileSpreadsheet, LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { parseRoster, type Field, type ParsedRoster } from "@/lib/roster/parseRoster";
import { readRows } from "@/lib/roster/readRows";
import { removeRoster, saveRoster, useRoster } from "@/lib/roster/store";
import { formatDate } from "./format-date";
import { PageHeader } from "./page-header";
import { Stepper } from "./stepper";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;
const SHOWN = 20;
/** Below this a percentage swings too much to mean anything. */
const SMALL = 10;

const COLUMNS: [Field, string, boolean][] = [
  ["id", "Employee ID", false],
  ["nationality", "Nationality", true],
  ["wage", "Monthly wage", true],
  ["hireDate", "Hire date", true],
  ["endDate", "End date", false],
  ["disabled", "Disabled", false],
  ["partTime", "Part time", false],
  ["qiwa", "Qiwa contract", false],
  ["iqama", "Iqama expiry", false],
  ["workPermit", "Work permit expiry", false],
  ["passport", "Passport expiry", false],
  ["contract", "Contract end", false],
];
// The byte-order mark makes Excel open it as UTF-8.
const TEMPLATE = `data:text/csv;charset=utf-8,${encodeURIComponent(
  `\uFEFF${COLUMNS.map(([, name]) => name).join(",")}\nE001,Saudi,9000,2023-01-15,,no,no,yes,,,2029-05-01,2027-12-31\nE002,Egyptian,4200,2024-03-01,,no,no,yes,2027-03-01,2027-03-01,2028-08-15,2027-02-28\n`,
)}`;

const cell = "px-4 py-2 text-start max-sm:px-2 max-sm:text-xs";
const table = "w-full text-sm";
const PREVIEW = 5;
/** Small files parse instantly; this keeps the spinner from flickering past. */
const MIN_LOADING_MS = 700;
/** The title and the wizard share one narrow, centred column. */
const column = "mx-auto w-full max-w-3xl";

export function RosterUpload() {
  const t = useTranslations("roster");
  const router = useRouter();
  const locale = useLocale();
  const saved = useRoster();
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<ParsedRoster | null>(null);
  const [problem, setProblem] = useState<"tooBig" | "unreadable" | "tooMany" | "notSaved" | "notRemoved" | null>(null);
  const [saving, setSaving] = useState(false);

  const [reading, setReading] = useState(false);
  const [opening, startOpening] = useTransition();

  async function open(file: File) {
    setResult(null);
    setProblem(null);
    setFileName(file.name);
    if (file.size > MAX_BYTES) return setProblem("tooBig");
    setReading(true);
    try {
      const [rows] = await Promise.all([readRows(file), new Promise((done) => setTimeout(done, MIN_LOADING_MS))]);
      if (rows.length > MAX_ROWS + 1) return setProblem("tooMany");
      setResult(parseRoster(rows));
    } catch {
      setProblem("unreadable");
    } finally {
      setReading(false);
    }
  }

  const employees = result?.employees ?? [];
  const saudis = employees.filter((e) => e.isSaudi).length;
  const skipped = new Set(result?.errors.map((e) => e.row)).size;
  const columnName = (field: Field) => COLUMNS.find(([key]) => key === field)![1];

  const stats = [
    [t("total"), employees.length],
    [t("saudi"), saudis],
    [t("nonSaudi"), employees.length - saudis],
    [t("leftOut"), skipped],
  ] as const;

  return (
    <>
      <PageHeader title={t("title")} width={column}>{t("intro")}</PageHeader>

      <div className={`${column} overflow-hidden rounded-sm border bg-card`}>
        <div className="border-b py-5">
          <Stepper steps={[t("step1"), t("step2"), t("step3")]} current={result ? 1 : 0} />
        </div>

        {!result ? (
          <div className="space-y-4 p-6 max-sm:p-3">
            {saved && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p className="text-muted-foreground">{t("inUse", { file: saved.fileName, count: saved.employees.length })}</p>
                <Button
                  variant="link"
                  size="sm"
                  onClick={async () => setProblem((await removeRoster()) ? null : "notRemoved")}
                >
                  {t("remove")}
                </Button>
              </div>
            )}

            {/* The file input covers the box, so a click or a dropped file both reach it. */}
            <div className="relative flex flex-col items-center gap-2 rounded-sm border border-dashed border-input bg-muted/40 px-4 py-12 text-center hover:border-primary has-focus-visible:ring-2 has-focus-visible:ring-ring">
              {reading ? (
                <LoaderCircle aria-hidden className="size-8 animate-spin text-primary" />
              ) : (
                <FileSpreadsheet aria-hidden className="size-8 text-primary" />
              )}
              <p className="font-medium" role="status">{reading ? t("reading") : t("drop")}</p>
              <p className="text-xs text-muted-foreground">{reading ? fileName : t("formats")}</p>
              <input
                type="file"
                aria-label={t("choose")}
                accept=".csv,.xlsx,.xls"
                disabled={reading}
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  // Cleared so the same file can be chosen again after fixing it.
                  e.target.value = "";
                  if (file) void open(file);
                }}
              />
            </div>
            {problem && (
              <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
                {t(problem)}
              </p>
            )}

            <a href={TEMPLATE} download="roster-template.csv" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
              <Download aria-hidden className="size-4" />
              {t("template")}
            </a>

            <ul className="list-disc space-y-1 ps-4 text-xs text-muted-foreground">
              <li>{t("privacy")}</li>
              <li>{t("leavers")}</li>
            </ul>

            <details className="group rounded-sm border">
              <summary className="cursor-pointer px-4 py-3 text-sm font-medium">{t("columnsTitle")}</summary>
              <p className="border-t px-4 py-2 text-xs text-muted-foreground">{t("columnsHint")}</p>
              <dl className="divide-y border-t">
                {COLUMNS.map(([field, name, required]) => (
                  <div key={field} className="px-4 py-2.5">
                    <dt className="flex items-center justify-between gap-2 text-sm font-medium">
                      <span dir="ltr">{name}</span>
                      <span className={`text-xs ${required ? "text-primary" : "font-normal text-muted-foreground"}`}>
                        {required ? t("required") : t("optional")}
                      </span>
                    </dt>
                    <dd className="text-xs text-muted-foreground">{t(`help.${field}`)}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </div>
        ) : (
          <>
            <div className="space-y-5 p-6 max-sm:p-3">
              <h2 className="font-semibold">{t("checkTitle", { file: fileName })}</h2>

              {result.missing.length > 0 ? (
                <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
                  {t("missing", { columns: result.missing.map(columnName).join(", ") })}
                </p>
              ) : (
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border bg-border sm:grid-cols-4">
                  {stats.map(([name, value]) => (
                    <div key={name} className="bg-card px-4 py-3">
                      <dt className="text-xs text-muted-foreground">{name}</dt>
                      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {employees.length > 0 && employees.length < SMALL && (
                <p className="text-sm text-amber-700 dark:text-amber-400">{t("fewRows")}</p>
              )}

              {result.errors.length > 0 && (
                <div className="space-y-2">
                  <p role="status" className="text-sm font-medium text-red-700 dark:text-red-400">{t("skipped", { count: skipped })}</p>
                  <div className="overflow-x-auto rounded-sm border">
                    <table className={table}>
                      <thead className="border-b bg-muted/60 text-muted-foreground">
                        <tr>
                          {(["row", "column", "problem"] as const).map((key) => (
                            <th key={key} scope="col" className={`${cell} font-medium`}>{t(key)}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {result.errors.slice(0, SHOWN).map((e, i) => (
                          <tr key={i}>
                            <td className={cell}>{e.row}</td>
                            <td className={cell}>{columnName(e.field)}</td>
                            <td className={cell}>{t(`errors.${e.code}`)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {result.errors.length > SHOWN && (
                    <p className="text-xs text-muted-foreground">{t("moreErrors", { count: result.errors.length - SHOWN })}</p>
                  )}
                </div>
              )}

              {result.warnings.length > 0 && (
                <div role="status" className="space-y-1 text-sm text-amber-700 dark:text-amber-400">
                  <p className="font-medium">{t("datesIgnored", { count: result.warnings.length })}</p>
                  <ul className="text-xs">
                    {result.warnings.slice(0, PREVIEW).map((w) => (
                      <li key={`${w.row}-${w.field}`}>
                        {t("row")} {w.row}, {columnName(w.field)}: {t(`errors.${w.code}`)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {employees.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">{t("preview", { count: Math.min(PREVIEW, employees.length) })}</p>
                  <div className="overflow-x-auto rounded-sm border">
                    <table className={table}>
                      <thead className="border-b bg-muted/60 text-muted-foreground">
                        <tr>
                          {[columnName("id"), columnName("nationality"), columnName("wage"), columnName("hireDate")].map((name) => (
                            <th key={name} scope="col" className={`${cell} font-medium`}>{name}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y tabular-nums">
                        {employees.slice(0, PREVIEW).map((e) => (
                          <tr key={e.id}>
                            <td className={`${cell} wrap-anywhere`}>{e.id}</td>
                            <td className={cell}>{e.isSaudi ? t("saudi") : t("nonSaudi")}</td>
                            <td className={cell}>{e.monthlyWage || "–"}</td>
                            <td className={`${cell} sm:whitespace-nowrap`}>{formatDate(e.hireDate, locale)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {problem && (
                <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
                  {t(problem)}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-between gap-3 border-t bg-muted/40 px-6 py-4 max-sm:px-3">
              <Button variant="outline" className="h-10 px-5" onClick={() => setResult(null)}>
                {t("another")}
              </Button>
              {employees.length > 0 && (
                <Button
                  className="h-10 px-5"
                  disabled={saving || opening}
                  onClick={async () => {
                    setSaving(true);
                    setProblem(null);
                    const saved = await saveRoster(fileName, employees);
                    setSaving(false);
                    if (saved) startOpening(() => router.push("/dashboard"));
                    else setProblem("notSaved");
                  }}
                >
                  {(saving || opening) && <LoaderCircle aria-hidden className="animate-spin" />}
                  {t("use")}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}

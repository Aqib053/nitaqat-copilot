"use client";

import { Download, FileSpreadsheet } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { parseRoster, type Field, type ParsedRoster } from "@/lib/roster/parseRoster";
import { readRows } from "@/lib/roster/readRows";
import { removeRoster, saveRoster, useRoster } from "@/lib/roster/store";
import { container, PageHeader } from "./page-header";
import { Panel } from "./panel";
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
];
// The byte-order mark makes Excel open it as UTF-8.
const TEMPLATE = `data:text/csv;charset=utf-8,${encodeURIComponent(
  `\uFEFF${COLUMNS.map(([, name]) => name).join(",")}\nE001,Saudi,9000,2023-01-15,,no,no,yes\nE002,Egyptian,4200,2024-03-01,,no,no,yes\n`,
)}`;

const cell = "px-4 py-2 text-start";
const table = "w-full text-sm";

export function RosterUpload() {
  const t = useTranslations("roster");
  const router = useRouter();
  const saved = useRoster();
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<ParsedRoster | null>(null);
  const [problem, setProblem] = useState<"tooBig" | "unreadable" | "tooMany" | "notSaved" | null>(null);

  const [reading, setReading] = useState(false);

  async function open(file: File) {
    setResult(null);
    setProblem(null);
    setFileName(file.name);
    if (file.size > MAX_BYTES) return setProblem("tooBig");
    setReading(true);
    try {
      const rows = await readRows(file);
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

  return (
    <>
      <PageHeader title={t("title")}>{t("intro")}</PageHeader>

      <div className={`${container} grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_26rem]`}>
        <div className="min-w-0 space-y-5">
          <Stepper steps={[t("step1"), t("step2"), t("step3")]} current={result ? 1 : 0} />

          {saved && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border bg-card px-4 py-3 text-sm">
              <p className="font-medium">{t("inUse", { file: saved.fileName, count: saved.employees.length })}</p>
              <Button variant="outline" size="sm" onClick={removeRoster}>
                {t("remove")}
              </Button>
            </div>
          )}

          {!result && (
          <Panel
            title={t("fileTitle")}
            action={
              <a href={TEMPLATE} download="roster-template.csv" className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
                <Download aria-hidden className="size-4" />
                {t("template")}
              </a>
            }
          >
            <div className="space-y-3">
              {/* The file input covers the box, so a click or a dropped file both reach it. */}
              <div className="relative flex flex-col items-center gap-2 rounded-sm border border-dashed border-input bg-muted/40 px-4 py-8 text-center hover:border-primary has-focus-visible:ring-2 has-focus-visible:ring-ring">
                <FileSpreadsheet aria-hidden className="size-7 text-primary" />
                <p className="text-sm font-medium" role="status">{reading ? t("reading") : t("drop")}</p>
                <p className="text-xs text-muted-foreground">{t("formats")}</p>
                <input
                  type="file"
                  aria-label={t("choose")}
                  accept=".csv,.xlsx,.xls"
                  className="absolute inset-0 cursor-pointer opacity-0"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    // Cleared so the same file can be chosen again after fixing it.
                    e.target.value = "";
                    if (file) void open(file);
                  }}
                />
              </div>
              <ul className="list-disc space-y-1 ps-4 text-xs text-muted-foreground">
                <li>{t("privacy")}</li>
                <li>{t("leavers")}</li>
              </ul>
              {problem && (
                <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
                  {t(problem)}
                </p>
              )}
            </div>
          </Panel>
          )}

      {result && (
        <Panel
          title={t("checkTitle", { file: fileName })}
          action={
            <Button variant="link" size="sm" onClick={() => setResult(null)}>
              {t("another")}
            </Button>
          }
          flush
        >
          <div role="status" className="space-y-2 border-b p-4 text-sm">
            {result.missing.length > 0 ? (
              <p className="font-medium text-red-700 dark:text-red-400">
                {t("missing", { columns: result.missing.map(columnName).join(", ") })}
              </p>
            ) : (
              <p className="font-medium">
                {t("summary", { count: employees.length, saudis, others: employees.length - saudis })}
              </p>
            )}
            {employees.length > 0 && employees.length < SMALL && <p className="text-amber-700 dark:text-amber-400">{t("fewRows")}</p>}
            {skipped > 0 && <p className="text-red-700 dark:text-red-400">{t("skipped", { count: skipped })}</p>}
          </div>

          {result.errors.length > 0 && (
            <div className="overflow-x-auto border-b">
              <table className={table}>
                <thead className="border-b text-muted-foreground">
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
              {result.errors.length > SHOWN && (
                <p className="border-t px-4 py-2 text-xs text-muted-foreground">
                  {t("moreErrors", { count: result.errors.length - SHOWN })}
                </p>
              )}
            </div>
          )}

          {employees.length > 0 && (
            <div className="p-4">
              <Button
                onClick={() => {
                  if (saveRoster(fileName, employees)) router.push("/dashboard");
                  else setProblem("notSaved");
                }}
              >
                {t("use", { count: employees.length })}
              </Button>
            </div>
          )}
        </Panel>
      )}

        </div>

        <Panel title={t("columnsTitle")} hint={t("columnsHint")} flush>
          <dl className="divide-y">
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
        </Panel>
      </div>
    </>
  );
}

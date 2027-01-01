"use client";

import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { parseRoster, type Field, type ParsedRoster } from "@/lib/roster/parseRoster";
import { readRows } from "@/lib/roster/readRows";
import { removeRoster, saveRoster, useRoster } from "@/lib/roster/store";
import { PageHeader } from "./page-header";
import { Panel } from "./panel";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;
const SHOWN = 20;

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

  async function open(file: File) {
    setResult(null);
    setProblem(null);
    setFileName(file.name);
    if (file.size > MAX_BYTES) return setProblem("tooBig");
    try {
      const rows = await readRows(file);
      if (rows.length > MAX_ROWS + 1) return setProblem("tooMany");
      setResult(parseRoster(rows));
    } catch {
      setProblem("unreadable");
    }
  }

  const employees = result?.employees ?? [];
  const saudis = employees.filter((e) => e.isSaudi).length;
  const skipped = new Set(result?.errors.map((e) => e.row)).size;
  const columnName = (field: Field) => COLUMNS.find(([key]) => key === field)![1];

  return (
    <div className="space-y-5">
      <PageHeader title={t("title")}>{t("intro")}</PageHeader>

      {saved && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-primary/40 bg-primary/8 px-3 py-2 text-sm">
          <p>{t("inUse", { file: saved.fileName, count: saved.employees.length })}</p>
          <Button variant="outline" size="sm" onClick={removeRoster}>
            {t("remove")}
          </Button>
        </div>
      )}

      <Panel
        title={t("fileTitle")}
        action={
          <a href={TEMPLATE} download="roster-template.csv" className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
            <Download aria-hidden className="size-4" />
            {t("template")}
          </a>
        }
      >
        <div className="space-y-2">
          <label className="block space-y-1.5">
            <span className="block text-sm font-medium">{t("choose")}</span>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              className="block w-full rounded-sm border border-input bg-card p-2 text-sm file:me-3 file:rounded-sm file:border-0 file:bg-primary file:px-3 file:py-1.5 file:font-medium file:text-primary-foreground"
              onChange={(e) => {
                const file = e.target.files?.[0];
                // Cleared so the same file can be chosen again after fixing it.
                e.target.value = "";
                if (file) void open(file);
              }}
            />
          </label>
          <p className="text-xs text-muted-foreground">{t("privacy")}</p>
          <p className="text-xs text-muted-foreground">{t("leavers")}</p>
          {problem && (
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
              {t(problem)}
            </p>
          )}
        </div>
      </Panel>

      {result && (
        <Panel title={t("checkTitle", { file: fileName })} flush>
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

      <Panel title={t("columnsTitle")} hint={t("columnsHint")} flush>
        <div className="overflow-x-auto">
          <table className={table}>
            <thead className="border-b text-muted-foreground">
              <tr>
                {(["column", "needed", "accepts"] as const).map((key) => (
                  <th key={key} scope="col" className={`${cell} font-medium`}>{t(key)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {COLUMNS.map(([field, name, required]) => (
                <tr key={field}>
                  <th scope="row" className={`${cell} font-medium whitespace-nowrap`} dir="ltr">{name}</th>
                  <td className={`${cell} whitespace-nowrap`}>{required ? t("required") : t("optional")}</td>
                  <td className={cell}>{t(`help.${field}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

import type { DocumentType, Employee } from "@/lib/nitaqat/nitaqatCalculator";

export type Field = "id" | "nationality" | "wage" | "hireDate" | "endDate" | "disabled" | "partTime" | "qiwa" | DocumentType;
export type ErrorCode = "required" | "invalid" | "hijri" | "beforeHire" | "duplicate";
export interface RowError {
  /** Row number as the spreadsheet shows it; the header is row 1. */
  row: number;
  field: Field;
  code: ErrorCode;
}
export interface ParsedRoster {
  employees: Employee[];
  errors: RowError[];
  /** Document dates that were ignored. The employee is still imported. */
  warnings: RowError[];
  /** Required columns that were not found. Nothing is imported if any is missing. */
  missing: Field[];
}

/** Accepted header names, compared without case, spaces or punctuation. */
const HEADERS: Record<Field, string[]> = {
  id: ["employeeid", "id", "employeenumber", "الرقمالوظيفي"],
  nationality: ["nationality", "الجنسية"],
  wage: ["monthlywage", "wage", "salary", "gosiwage", "الأجرالشهري", "الأجر", "الراتب"],
  hireDate: ["hiredate", "joiningdate", "startdate", "تاريخالتعيين", "تاريخالمباشرة"],
  endDate: ["enddate", "terminationdate", "تاريخالانتهاء"],
  disabled: ["disabled", "disability", "ذوإعاقة", "إعاقة"],
  partTime: ["parttime", "دوامجزئي"],
  qiwa: ["qiwacontract", "qiwadocumented", "عقدقوى"],
  iqama: ["iqamaexpiry", "iqamaexpirydate", "انتهاءالإقامة"],
  workPermit: ["workpermitexpiry", "workpermitexpirydate", "انتهاءرخصةالعمل"],
  passport: ["passportexpiry", "passportexpirydate", "انتهاءجوازالسفر"],
  contract: ["contractend", "contractenddate", "contractexpiry", "انتهاءالعقد"],
};
const DOCUMENTS: DocumentType[] = ["iqama", "workPermit", "passport", "contract"];
const REQUIRED: Field[] = ["nationality", "wage", "hireDate"];

const SAUDI = new Set(["saudi", "saudiarabian", "saudiarabia", "sa", "sau", "ksa", "سعودي", "سعودية", "السعودية"]);
const YES = new Set(["yes", "y", "true", "1", "نعم"]);
const NO = new Set(["no", "n", "false", "0", "لا"]);

/** Arabic-Indic digits and separators to Latin. */
const latin = (value: unknown) =>
  String(value ?? "")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/٫/g, ".")
    .replace(/[٬،]/g, ",")
    .trim();

const key = (value: unknown) => latin(value).toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

function parseWage(value: unknown): number | null {
  const text = latin(value).replace(/sar|ريال|[\s,]/gi, "");
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : null;
}

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Gregorian dates only: YYYY-MM-DD, DD/MM/YYYY or an Excel day number. */
function parseDate(value: unknown): string | "hijri" | null {
  if (typeof value === "number") {
    // Excel counts days from 1899-12-30. The range is 1950 to 2099.
    return value >= 18264 && value <= 73050 ? iso(Date.UTC(1899, 11, 30) + Math.floor(value) * 86_400_000) : null;
  }
  const text = latin(value);
  const ymd = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(text);
  const dmy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(text);
  const [y, m, d] = ymd
    ? [ymd[1], ymd[2], ymd[3]].map(Number)
    : dmy
      ? [dmy[3], dmy[2], dmy[1]].map(Number)
      : [];
  if (y === undefined) return null;
  if (y >= 1300 && y < 1600) return "hijri";
  const date = iso(Date.UTC(y, m - 1, d));
  // Date rolls 30 February into March, so check it came back unchanged.
  return date === `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` ? date : null;
}

/** `rows` is the sheet as arrays of cells, header row first. */
export function parseRoster(rows: unknown[][]): ParsedRoster {
  const header = (rows[0] ?? []).map(key);
  const columns = {} as Partial<Record<Field, number>>;
  for (const field of Object.keys(HEADERS) as Field[]) {
    const at = header.findIndex((name) => HEADERS[field].some((alias) => key(alias) === name));
    if (at >= 0) columns[field] = at;
  }

  const missing = REQUIRED.filter((field) => columns[field] === undefined);
  const employees: Employee[] = [];
  const errors: RowError[] = [];
  const warnings: RowError[] = [];
  if (missing.length) return { employees, errors, warnings, missing };

  const seen = new Set<string>();

  rows.slice(1).forEach((cells, i) => {
    if (cells.every((cell) => latin(cell) === "")) return;
    const row = i + 2;
    const raw = (field: Field) => (columns[field] === undefined ? "" : (cells[columns[field]] ?? ""));
    const before = errors.length;
    const fail = (field: Field, code: ErrorCode) => errors.push({ row, field, code });

    const nationality = key(raw("nationality"));
    if (!nationality) fail("nationality", "required");
    const isSaudi = SAUDI.has(nationality);

    // Only Saudi wages affect the calculation.
    const hasWage = latin(raw("wage")) !== "";
    const wage = hasWage ? parseWage(raw("wage")) : 0;
    if (!hasWage && isSaudi) fail("wage", "required");
    else if (wage === null) fail("wage", "invalid");

    const date = (field: "hireDate" | "endDate") => {
      const parsed = parseDate(raw(field));
      if (parsed === "hijri") fail(field, "hijri");
      else if (parsed === null) fail(field, "invalid");
      else return parsed;
    };
    const hireDate = latin(raw("hireDate")) ? date("hireDate") : void fail("hireDate", "required");
    const endDate = latin(raw("endDate")) ? date("endDate") : undefined;
    if (hireDate && endDate && endDate < hireDate) fail("endDate", "beforeHire");

    const flag = (field: "disabled" | "partTime" | "qiwa") => {
      const text = key(raw(field));
      if (!text) return undefined;
      if (YES.has(text)) return true;
      if (NO.has(text)) return false;
      fail(field, "invalid");
    };
    const isDisabled = flag("disabled");
    const isPartTime = flag("partTime");
    const qiwa = flag("qiwa");

    const id = latin(raw("id")) || `row-${row}`;
    if (errors.length > before) return;
    if (seen.has(id)) return void fail("id", "duplicate");
    seen.add(id);

    const expiry: Partial<Record<DocumentType, string>> = {};
    for (const type of DOCUMENTS) {
      if (!latin(raw(type))) continue;
      const parsed = parseDate(raw(type));
      if (parsed === "hijri" || parsed === null) warnings.push({ row, field: type, code: parsed ?? "invalid" });
      else expiry[type] = parsed;
    }

    employees.push({
      id,
      isSaudi,
      monthlyWage: wage!,
      hireDate: hireDate!,
      ...(endDate && { endDate }),
      ...(isDisabled && { isDisabled }),
      ...(isPartTime && { isPartTime }),
      ...(qiwa === false && { qiwaDocumented: false }),
      ...(Object.keys(expiry).length > 0 && { expiry }),
    });
  });

  return { employees, errors, warnings, missing };
}

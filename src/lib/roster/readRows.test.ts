import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { parseRoster } from "./parseRoster";
import { readRows } from "./readRows";

const file = (name: string, content: BlobPart) => Object.assign(new Blob([content]), { name });
const parse = async (f: ReturnType<typeof file>) => parseRoster(await readRows(f));

describe("readRows", () => {
  it("reads UTF-8 Arabic CSV and keeps day-first dates as typed", async () => {
    const { employees } = await parse(file("r.csv", "الجنسية,الأجر الشهري,تاريخ التعيين\nسعودي,9000,03/02/2024\n"));
    expect(employees[0]).toMatchObject({ isSaudi: true, monthlyWage: 9000, hireDate: "2024-02-03" });
  });

  it("reads real date cells from an .xlsx file", async () => {
    const book = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet(
      [["Nationality", "Wage", "Hire date"], ["Saudi", 5000, new Date(Date.UTC(2023, 0, 15))]],
      { cellDates: true, UTC: true },
    );
    XLSX.utils.book_append_sheet(book, sheet, "Staff");
    const bytes = XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    const { employees, errors } = await parse(file("r.xlsx", bytes));
    expect(errors).toEqual([]);
    expect(employees[0].hireDate).toBe("2023-01-15");
  });
});

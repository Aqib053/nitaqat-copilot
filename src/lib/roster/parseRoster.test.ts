import { describe, expect, it } from "vitest";
import { parseRoster } from "./parseRoster";

const HEADER = ["Employee ID", "Nationality", "Monthly wage", "Hire date", "End date", "Disabled", "Part time", "Qiwa contract"];
const parse = (...rows: unknown[][]) => parseRoster([HEADER, ...rows]);

describe("parseRoster", () => {
  it("reads a Saudi and a non-Saudi", () => {
    const { employees, errors } = parse(
      ["E1", "Saudi", "9000", "2023-01-15"],
      ["E2", "Egyptian", "", "2024-03-01"],
    );
    expect(errors).toEqual([]);
    expect(employees).toEqual([
      { id: "E1", isSaudi: true, monthlyWage: 9000, hireDate: "2023-01-15" },
      { id: "E2", isSaudi: false, monthlyWage: 0, hireDate: "2024-03-01" },
    ]);
  });

  it("accepts Arabic headers, nationality, digits and yes/no", () => {
    const { employees, errors } = parseRoster([
      ["الجنسية", "الأجر الشهري", "تاريخ التعيين", "ذو إعاقة", "عقد قوى"],
      ["سعودية", "٤٬٥٠٠", "١٥/٠١/٢٠٢٣", "نعم", "لا"],
    ]);
    expect(errors).toEqual([]);
    expect(employees).toEqual([
      { id: "row-2", isSaudi: true, monthlyWage: 4500, hireDate: "2023-01-15", isDisabled: true, qiwaDocumented: false },
    ]);
  });

  it("reads Excel date serials, day-first dates and formatted wages", () => {
    const { employees } = parse(
      ["E1", "KSA", "SAR 12,500.50", 44941, 45658, "no", "yes"],
      ["E2", "saudi arabian", 4000, "3/2/2024"],
    );
    expect(employees[0]).toMatchObject({ monthlyWage: 12500.5, hireDate: "2023-01-15", endDate: "2025-01-01", isPartTime: true });
    expect(employees[1].hireDate).toBe("2024-02-03");
  });

  it("names the columns that are missing and imports nothing", () => {
    const result = parseRoster([["Nationality", "Name"], ["Saudi", "x"]]);
    expect(result.missing).toEqual(["wage", "hireDate"]);
    expect(result.employees).toEqual([]);
  });

  it("reports bad rows by spreadsheet row number and keeps the good ones", () => {
    const { employees, errors } = parse(
      ["E1", "", "9000", "2023-01-15"],
      ["E2", "Saudi", "", "2023-01-15"],
      ["E3", "Saudi", "-5", "2023-01-15"],
      ["E4", "Saudi", "9000", "2023-02-30"],
      ["E5", "Saudi", "9000", "1445-01-01"],
      ["E6", "Saudi", "9000", "2023-01-15", "", "maybe"],
      ["E7", "Saudi", "9000", "2023-01-15", "2022-01-01"],
      ["E8", "Saudi", "9000", "2023-01-15"],
      ["E8", "Saudi", "9000", "2023-01-15"],
    );
    expect(employees.map((e) => e.id)).toEqual(["E8"]);
    expect(errors).toEqual([
      { row: 2, field: "nationality", code: "required" },
      { row: 3, field: "wage", code: "required" },
      { row: 4, field: "wage", code: "invalid" },
      { row: 5, field: "hireDate", code: "invalid" },
      { row: 6, field: "hireDate", code: "hijri" },
      { row: 7, field: "disabled", code: "invalid" },
      { row: 8, field: "endDate", code: "beforeHire" },
      { row: 10, field: "id", code: "duplicate" },
    ]);
  });

  it("skips blank rows and treats an empty file as missing every required column", () => {
    expect(parse(["", "", "", ""], ["E1", "Saudi", "9000", "2023-01-15"]).employees).toHaveLength(1);
    expect(parseRoster([]).missing).toEqual(["nationality", "wage", "hireDate"]);
  });
});

describe("document expiry dates", () => {
  const header = ["Nationality", "Monthly wage", "Hire date", "Iqama expiry", "Work permit expiry", "Passport expiry", "Contract end"];

  it("reads the four optional dates", () => {
    const { employees, warnings } = parseRoster([header, ["Indian", "", "2023-01-15", "2027-02-01", "15/03/2027", "", "2027-12-31"]]);
    expect(warnings).toEqual([]);
    expect(employees[0].expiry).toEqual({ iqama: "2027-02-01", workPermit: "2027-03-15", contract: "2027-12-31" });
  });

  it("keeps the employee when a document date is unreadable, so the ratio is unchanged", () => {
    const { employees, errors, warnings } = parseRoster([header, ["Indian", "", "2023-01-15", "1448-05-01", "soon", "", ""]]);
    expect(errors).toEqual([]);
    expect(employees).toHaveLength(1);
    expect(employees[0]).not.toHaveProperty("expiry");
    expect(warnings).toEqual([
      { row: 2, field: "iqama", code: "hijri" },
      { row: 2, field: "workPermit", code: "invalid" },
    ]);
  });
});

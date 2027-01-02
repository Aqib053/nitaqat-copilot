import { describe, expect, it } from "vitest";
import type { Employee } from "../nitaqat/nitaqatCalculator";
import { countByWindow, dueDocuments, windowOf } from "./expiry";

const worker = (id: string, extra: Partial<Employee>): Employee => ({
  id,
  isSaudi: false,
  monthlyWage: 3000,
  hireDate: "2023-01-01",
  ...extra,
});

describe("windowOf", () => {
  it("puts each day count in the 30, 60 and 90 day windows", () => {
    expect([-1, 0, 30, 31, 60, 61, 90, 91].map(windowOf)).toEqual(["expired", "d30", "d30", "d60", "d60", "d90", "d90", null]);
  });
});

describe("dueDocuments", () => {
  it("lists expired and upcoming documents, soonest first", () => {
    const due = dueDocuments(
      [
        worker("A", { expiry: { iqama: "2027-03-01", passport: "2026-12-25" } }),
        worker("B", { expiry: { contract: "2027-01-12" } }),
        worker("C", { expiry: { workPermit: "2027-12-01" } }),
      ],
      "2027-01-02",
    );
    expect(due.map((d) => [d.id, d.type, d.days, d.window])).toEqual([
      ["A", "passport", -8, "expired"],
      ["B", "contract", 10, "d30"],
      ["A", "iqama", 58, "d60"],
    ]);
  });

  it("ignores people who have left", () => {
    const left = worker("A", { endDate: "2027-01-01", expiry: { iqama: "2027-01-10" } });
    expect(dueDocuments([left], "2027-01-02")).toEqual([]);
  });

  it("counts each window", () => {
    const due = dueDocuments([worker("A", { expiry: { iqama: "2027-01-03", passport: "2027-01-04" } })], "2027-01-02");
    expect(countByWindow(due)).toEqual({ expired: 0, d30: 2, d60: 0, d90: 0 });
  });
});

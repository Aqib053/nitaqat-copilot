import { describe, expect, it } from "vitest";
import { endOfService, type Reason } from "./eosb";

const run = (hireDate: string, lastDay: string, reason: Reason = "employer", wage = 12000) =>
  endOfService({ wage, hireDate, lastDay, reason })!;

describe("endOfService", () => {
  it("pays half a month for each of the first five years, then a full month (Art. 84)", () => {
    const r = run("2019-01-01", "2025-12-31"); // 7 years
    expect(r.years).toBe(7);
    expect([r.firstPart, r.laterPart, r.full, r.payable]).toEqual([30000, 24000, 54000, 54000]);
  });

  it("pro-rates part of a year", () => {
    const r = run("2024-01-01", "2025-07-01"); // 1 year and 182 of 365 days
    expect([r.fullYears, r.days]).toEqual([1, 182]);
    expect(r.payable).toBeCloseTo(12000 * 0.5 * (1 + 182 / 365), 2);
  });

  it.each([
    ["2024-01-01", "2025-12-30", 0], // one day short of 2 years
    ["2024-01-01", "2025-12-31", 1 / 3], // 2 years
    ["2021-01-01", "2025-12-31", 1 / 3], // exactly 5
    ["2021-01-01", "2026-01-01", 2 / 3], // 5 years and 1 day
    ["2016-01-01", "2025-12-30", 2 / 3], // one day short of 10
    ["2016-01-01", "2025-12-31", 1], // 10 years
  ])("reduces the award on resignation: %s to %s (Art. 85)", (hire, last, share) => {
    const r = run(hire, last, "resigned");
    expect(r.share).toBeCloseTo(share);
    expect(r.payable).toBeCloseTo(r.full * share, 2);
  });

  it("pays in full when the worker leaves for cause or under Art. 87, and nothing under Art. 80", () => {
    expect(run("2024-01-01", "2024-12-31", "employerBreach").share).toBe(1);
    expect(run("2024-01-01", "2024-12-31", "protected").share).toBe(1);
    expect(run("2015-01-01", "2025-12-31", "misconduct").payable).toBe(0);
  });

  it("returns null for input it cannot calculate", () => {
    const base = { wage: 5000, hireDate: "2024-01-01", lastDay: "2024-06-01", reason: "employer" as const };
    expect(endOfService({ ...base, lastDay: "2023-12-31" })).toBeNull();
    expect(endOfService({ ...base, wage: 0 })).toBeNull();
    expect(endOfService({ ...base, hireDate: "" })).toBeNull();
  });
});

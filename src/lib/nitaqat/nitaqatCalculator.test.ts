import { describe, expect, it } from "vitest";
import {
  DEFAULT_RULES,
  addDays,
  applyScenario,
  classify,
  forecast,
  requiredSaudiHires,
  rollingAverage,
  snapshot,
  type BandCurves,
  type Employee,
} from "./nitaqatCalculator";

const AS_OF = "2026-12-31";

let nextId = 0;
const emp = (over: Partial<Employee> = {}): Employee => ({
  id: `e${nextId++}`,
  isSaudi: true,
  monthlyWage: 8000,
  hireDate: "2020-01-01",
  ...over,
});
const many = (n: number, over: Partial<Employee> = {}) =>
  Array.from({ length: n }, () => emp(over));

// Flat thresholds (m = 0) keep expected bands easy to read.
const CURVES: BandCurves = {
  lowGreen: { m: 0, c: 10 },
  mediumGreen: { m: 0, c: 20 },
  highGreen: { m: 0, c: 30 },
  platinum: { m: 0, c: 40 },
};

const units = (over: Partial<Employee>) => snapshot([emp(over)], AS_OF).saudiUnits;

describe("Saudi weighting", () => {
  it.each([
    [4000, 1],
    [3999, 0.5],
    [3000, 0.5],
    [2999, 0],
  ])("wage %i counts as %d", (monthlyWage, expected) => {
    expect(units({ monthlyWage })).toBe(expected);
  });

  it("counts every wage under 4,000 as 0.5 when the half floor is set to 0", () => {
    const s = snapshot([emp({ monthlyWage: 1500 })], AS_OF, {
      ...DEFAULT_RULES,
      halfWageFloor: 0,
    });
    expect(s.saudiUnits).toBe(0.5);
  });

  it("counts an eligible part-time Saudi as 0.5", () => {
    expect(units({ isPartTime: true })).toBe(0.5);
  });

  it("counts nothing without a documented Qiwa contract", () => {
    expect(units({ qiwaDocumented: false })).toBe(0);
  });

  it("counts a Saudi with a disability as 4, within the 10% cap", () => {
    const staff = [emp({ isDisabled: true }), ...many(9, { isSaudi: false })];
    expect(snapshot(staff, AS_OF).saudiUnits).toBe(4);
  });

  it("counts Saudis with a disability above the cap as ordinary staff", () => {
    const staff = [...many(2, { isDisabled: true }), ...many(8, { isSaudi: false })];
    expect(snapshot(staff, AS_OF).saudiUnits).toBe(5); // one at 4, one at 1
  });
});

describe("snapshot", () => {
  it("divides weighted Saudis by weighted Saudis plus expats", () => {
    const staff = [...many(3), emp({ monthlyWage: 3500 }), ...many(6, { isSaudi: false })];
    const s = snapshot(staff, AS_OF);
    expect(s).toMatchObject({ saudiUnits: 3.5, expatUnits: 6, headcount: 10 });
    expect(s.ratio).toBeCloseTo((3.5 / 9.5) * 100);
  });

  it("only includes people employed on the date", () => {
    const staff = [
      emp({ hireDate: addDays(AS_OF, 1) }),
      emp({ endDate: AS_OF }),
      emp({ endDate: addDays(AS_OF, 1) }),
    ];
    expect(snapshot(staff, AS_OF).headcount).toBe(1);
  });

  it("is 0 for an empty roster", () => {
    expect(snapshot([], AS_OF).ratio).toBe(0);
  });
});

describe("rollingAverage", () => {
  it("averages 26 weekly snapshots, so a new hire is diluted", () => {
    const staff = [...many(10, { isSaudi: false }), emp({ hireDate: AS_OF })];
    const r = rollingAverage(staff, AS_OF);
    expect(r.saudiUnits).toBeCloseTo(1 / 26);
    expect(r.ratio).toBeCloseTo((1 / 26 / (10 + 1 / 26)) * 100);
  });

  it("ignores weeks before the company had any employees", () => {
    expect(rollingAverage([emp({ hireDate: AS_OF })], AS_OF).ratio).toBe(100);
  });
});

describe("classify", () => {
  it.each([
    [9.99, "red"],
    [10, "lowGreen"],
    [20, "mediumGreen"],
    [30, "highGreen"],
    [40, "platinum"],
  ])("ratio %d is %s", (ratio, band) => {
    expect(classify(ratio, 100, CURVES)).toBe(band);
  });

  it("raises thresholds with size along y = m ln(x) + c", () => {
    const curves = { ...CURVES, lowGreen: { m: 2, c: 10 } };
    expect(classify(15, 100, curves)).toBe("red"); // needs 2 ln(100) + 10 = 19.2
    expect(classify(15, 10, curves)).toBe("lowGreen"); // needs 14.6
  });
});

describe("applyScenario", () => {
  const staff = [...many(5), ...many(5, { isSaudi: false })];

  it("adds hires from the effective date without touching the input", () => {
    const next = applyScenario(staff, {
      effectiveDate: "2027-02-01",
      saudiHires: 3,
      expatHires: 12,
      saudiWage: 8000,
    });
    expect(next).toHaveLength(25);
    expect(staff).toHaveLength(10);
    expect(snapshot(next, "2027-01-31").headcount).toBe(10);
    expect(snapshot(next, "2027-02-01").headcount).toBe(25);
  });

  it("ends employment for resignations", () => {
    const next = applyScenario(staff, { effectiveDate: AS_OF, saudiExits: 4 });
    expect(snapshot(next, AS_OF)).toMatchObject({ saudiUnits: 1, expatUnits: 5 });
  });

  it("removes no more people than are employed", () => {
    const next = applyScenario(staff, { effectiveDate: AS_OF, expatExits: 99 });
    expect(snapshot(next, AS_OF)).toMatchObject({ saudiUnits: 5, expatUnits: 0 });
  });
});

describe("forecast", () => {
  it("returns weekly points that converge on the new ratio after 26 weeks", () => {
    const staff = [...many(2), ...many(8, { isSaudi: false })];
    const next = applyScenario(staff, { effectiveDate: AS_OF, saudiHires: 10, saudiWage: 8000 });
    const points = forecast(next, AS_OF, 26, CURVES);
    expect(points).toHaveLength(27);
    expect(points[0].rolling.ratio).toBeLessThan(points[0].instant.ratio);
    expect(points[26].date).toBe(addDays(AS_OF, 182));
    expect(points[26].rolling.ratio).toBeCloseTo(60);
    expect(points[26].band).toBe("platinum");
  });
});

describe("requiredSaudiHires", () => {
  const staff = [...many(1), ...many(9, { isSaudi: false })]; // 10%
  const base = {
    employees: staff,
    curves: CURVES,
    hireDate: AS_OF,
    targetBand: "highGreen" as const,
    saudiWage: 8000,
  };

  it("finds the fewest hires that reach the band once fully averaged", () => {
    // (1 + n) / (10 + n) >= 30%  =>  n = 3
    expect(requiredSaudiHires({ ...base, targetDate: addDays(AS_OF, 182) })).toBe(3);
  });

  it("needs more hires for a nearer target date", () => {
    expect(requiredSaudiHires({ ...base, targetDate: addDays(AS_OF, 91) })).toBeGreaterThan(3);
  });

  it("returns 0 when already there", () => {
    expect(
      requiredSaudiHires({ ...base, targetBand: "lowGreen", targetDate: AS_OF }),
    ).toBe(0);
  });

  it("returns null when hiring cannot get there in time", () => {
    // Half-weight hires with only one week of 26 in the window.
    expect(
      requiredSaudiHires({ ...base, targetBand: "platinum", targetDate: AS_OF, maxHires: 20 }),
    ).toBeNull();
  });
});

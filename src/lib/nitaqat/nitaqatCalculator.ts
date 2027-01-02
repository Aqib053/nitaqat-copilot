/**
 * Nitaqat (Saudization) calculation engine. Pure functions, no I/O.
 *
 * The default weights come from secondary sources, not official MHRSD text.
 * Confirm them against the current MHRSD procedural guide before relying on
 * results. Every weight is a field of `NitaqatRules` so it can be changed
 * without touching the logic.
 */

export interface NitaqatRules {
  /** A Saudi earning at least this counts as 1. */
  fullWageFloor: number;
  /** Below the full floor but at least this counts as 0.5; below this counts 0. */
  halfWageFloor: number;
  disabledWeight: number;
  /** Share of headcount that may be counted at `disabledWeight`. */
  disabledCapShare: number;
  partTimeWeight: number;
  windowWeeks: number;
}

export const DEFAULT_RULES: NitaqatRules = {
  fullWageFloor: 4000,
  halfWageFloor: 3000,
  disabledWeight: 4,
  disabledCapShare: 0.1,
  partTimeWeight: 0.5,
  windowWeeks: 26,
};

export type DocumentType = "iqama" | "workPermit" | "passport" | "contract";

export interface Employee {
  id: string;
  isSaudi: boolean;
  /** GOSI-registered monthly wage in SAR. */
  monthlyWage: number;
  /** ISO date, YYYY-MM-DD. */
  hireDate: string;
  /** First day no longer employed. */
  endDate?: string;
  isDisabled?: boolean;
  isPartTime?: boolean;
  /** Saudis without an authenticated Qiwa contract do not count. Default true. */
  qiwaDocumented?: boolean;
  /** Expiry dates of documents, for the compliance calendar. Not part of the ratio. */
  expiry?: Partial<Record<DocumentType, string>>;
}

export type Band = "red" | "lowGreen" | "mediumGreen" | "highGreen" | "platinum";
export const BANDS: Band[] = ["red", "lowGreen", "mediumGreen", "highGreen", "platinum"];

/** Minimum Saudization % for a band is m * ln(workforce) + c. */
export type BandCurves = Record<Exclude<Band, "red">, { m: number; c: number }>;

export interface Snapshot {
  saudiUnits: number;
  expatUnits: number;
  headcount: number;
  /** Saudization percentage, 0 to 100. */
  ratio: number;
}

export interface Scenario {
  effectiveDate: string;
  saudiHires?: number;
  expatHires?: number;
  saudiExits?: number;
  expatExits?: number;
  /** Wage given to Saudi hires. Defaults to the full-weight floor. */
  saudiWage?: number;
}

export interface ForecastPoint {
  date: string;
  instant: Snapshot;
  rolling: Snapshot;
  /** Band of the rolling average. */
  band: Band;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const isActive = (e: Employee, date: string) =>
  e.hireDate <= date && (!e.endDate || e.endDate > date);

const toRatio = (saudi: number, expat: number) =>
  saudi + expat === 0 ? 0 : (saudi / (saudi + expat)) * 100;

export function snapshot(
  employees: Employee[],
  date: string,
  rules: NitaqatRules = DEFAULT_RULES,
): Snapshot {
  const active = employees.filter((e) => isActive(e, date));
  let disabledSlots = Math.floor(active.length * rules.disabledCapShare);
  let saudiUnits = 0;
  let expatUnits = 0;

  for (const e of active) {
    if (!e.isSaudi) {
      expatUnits += 1;
    } else if (e.qiwaDocumented === false || e.monthlyWage < rules.halfWageFloor) {
      continue;
    } else if (e.isPartTime) {
      saudiUnits += rules.partTimeWeight;
    } else if (e.monthlyWage < rules.fullWageFloor) {
      saudiUnits += 0.5;
    } else if (e.isDisabled && disabledSlots > 0) {
      disabledSlots -= 1;
      saudiUnits += rules.disabledWeight;
    } else {
      saudiUnits += 1;
    }
  }

  return { saudiUnits, expatUnits, headcount: active.length, ratio: toRatio(saudiUnits, expatUnits) };
}

/** Average of the weekly snapshots ending on `asOf`. Weeks with no staff are skipped. */
export function rollingAverage(
  employees: Employee[],
  asOf: string,
  rules: NitaqatRules = DEFAULT_RULES,
): Snapshot {
  const weeks = Array.from({ length: rules.windowWeeks }, (_, i) =>
    snapshot(employees, addDays(asOf, -7 * i), rules),
  ).filter((s) => s.headcount > 0);

  const mean = (pick: (s: Snapshot) => number) =>
    weeks.length === 0 ? 0 : weeks.reduce((sum, s) => sum + pick(s), 0) / weeks.length;

  const saudiUnits = mean((s) => s.saudiUnits);
  const expatUnits = mean((s) => s.expatUnits);
  return {
    saudiUnits,
    expatUnits,
    headcount: mean((s) => s.headcount),
    ratio: toRatio(saudiUnits, expatUnits),
  };
}

export function thresholds(workforce: number, curves: BandCurves) {
  const at = ({ m, c }: { m: number; c: number }) => m * Math.log(Math.max(workforce, 1)) + c;
  return {
    lowGreen: at(curves.lowGreen),
    mediumGreen: at(curves.mediumGreen),
    highGreen: at(curves.highGreen),
    platinum: at(curves.platinum),
  };
}

export function classify(ratio: number, workforce: number, curves: BandCurves): Band {
  const min = thresholds(workforce, curves);
  const met = BANDS.filter((b) => b !== "red" && ratio + 1e-9 >= min[b]);
  return met.at(-1) ?? "red";
}

export const bandOf = (s: Snapshot, curves: BandCurves): Band =>
  classify(s.ratio, s.saudiUnits + s.expatUnits, curves);

/** Returns a new roster with the scenario applied. Exits remove the newest hires first. */
export function applyScenario(
  employees: Employee[],
  scenario: Scenario,
  rules: NitaqatRules = DEFAULT_RULES,
): Employee[] {
  const { effectiveDate } = scenario;
  const leaving = new Set<Employee>();

  for (const [isSaudi, count] of [
    [true, scenario.saudiExits ?? 0],
    [false, scenario.expatExits ?? 0],
  ] as const) {
    employees
      .filter((e) => e.isSaudi === isSaudi && isActive(e, effectiveDate))
      .sort((a, b) => b.hireDate.localeCompare(a.hireDate))
      .slice(0, count)
      .forEach((e) => leaving.add(e));
  }

  const hires = (isSaudi: boolean, count: number): Employee[] =>
    Array.from({ length: count }, (_, i) => ({
      id: `scenario-${isSaudi ? "saudi" : "expat"}-${i}`,
      isSaudi,
      monthlyWage: isSaudi ? (scenario.saudiWage ?? rules.fullWageFloor) : 0,
      hireDate: effectiveDate,
    }));

  return [
    ...employees.map((e) => (leaving.has(e) ? { ...e, endDate: effectiveDate } : e)),
    ...hires(true, scenario.saudiHires ?? 0),
    ...hires(false, scenario.expatHires ?? 0),
  ];
}

export function forecast(
  employees: Employee[],
  from: string,
  weeks: number,
  curves: BandCurves,
  rules: NitaqatRules = DEFAULT_RULES,
): ForecastPoint[] {
  return Array.from({ length: weeks + 1 }, (_, i) => {
    const date = addDays(from, 7 * i);
    const rolling = rollingAverage(employees, date, rules);
    return {
      date,
      instant: snapshot(employees, date, rules),
      rolling,
      band: bandOf(rolling, curves),
    };
  });
}

/**
 * Fewest Saudi hires on `hireDate` for the rolling average on `targetDate` to
 * reach `targetBand`. Null if `maxHires` is not enough.
 */
export function requiredSaudiHires(input: {
  employees: Employee[];
  curves: BandCurves;
  hireDate: string;
  targetDate: string;
  targetBand: Band;
  saudiWage?: number;
  maxHires?: number;
  rules?: NitaqatRules;
}): number | null {
  const { employees, curves, hireDate, targetDate, targetBand, saudiWage } = input;
  const rules = input.rules ?? DEFAULT_RULES;

  // Linear search: size-dependent thresholds move as people are added.
  for (let n = 0; n <= (input.maxHires ?? 1000); n++) {
    const roster = applyScenario(employees, { effectiveDate: hireDate, saudiHires: n, saudiWage }, rules);
    const band = bandOf(rollingAverage(roster, targetDate, rules), curves);
    if (BANDS.indexOf(band) >= BANDS.indexOf(targetBand)) return n;
  }
  return null;
}

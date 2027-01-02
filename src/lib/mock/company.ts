import { addDays, type BandCurves, type Employee } from "../nitaqat/nitaqatCalculator";

/** Fixed so server and browser render the same numbers. */
export const MOCK_AS_OF = "2026-12-31";

export const SECTORS = [
  "construction",
  "retail",
  "it",
  "hospitality",
  "healthcare",
  "manufacturing",
] as const;
export type Sector = (typeof SECTORS)[number];

// INVENTED placeholder coefficients, matching supabase/seed.sql. Not MHRSD figures.
const BASE: Record<Sector, number> = {
  construction: 4,
  retail: 18,
  it: 16,
  hospitality: 17,
  healthcare: 20,
  manufacturing: 12,
};

export function curvesFor(sector: Sector): BandCurves {
  const at = (step: number) => ({ m: 1, c: BASE[sector] + step });
  return { lowGreen: at(0), mediumGreen: at(5), highGreen: at(10), platinum: at(18) };
}

function group(
  count: number,
  prefix: string,
  isSaudi: boolean,
  monthlyWage: number,
  hireDate = "2023-01-15",
): Employee[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-${i}`,
    isSaudi,
    monthlyWage,
    hireDate,
  }));
}

/** A fictional 192-person contractor sitting just inside Low Green. */
export const MOCK_EMPLOYEES: Employee[] = [
  ...group(17, "sa", true, 9000),
  ...group(3, "sa-new", true, 7000, "2026-11-01"),
  ...group(2, "sa-half", true, 3500),
  // Some expatriates get document dates around today, so the calendar has something to show.
  ...group(170, "ex", false, 4200).map((e, i) =>
    i < 24
      ? { ...e, expiry: { [(["iqama", "workPermit", "passport", "contract"] as const)[i % 4]]: addDays(MOCK_AS_OF, i * 5 - 12) } }
      : e,
  ),
];

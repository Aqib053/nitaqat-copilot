/**
 * End-of-service award under the Saudi Labor Law (Royal Decree M/51),
 * Articles 84, 85, 87 and 80, as published in English by HRSD.
 */
import { addDays } from "../nitaqat/nitaqatCalculator";

export const REASONS = ["employer", "resigned", "employerBreach", "protected", "misconduct"] as const;
/**
 * employer: contract ended or terminated by the employer.
 * employerBreach: worker left for a cause in Art. 81.
 * protected: force majeure, or marriage or childbirth (Art. 87).
 * misconduct: dismissed under Art. 80.
 */
export type Reason = (typeof REASONS)[number];

const DAY = 86_400_000;
const time = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

function anniversary(hireDate: string, years: number): number {
  const [y, m, d] = hireDate.split("-").map(Number);
  return Date.UTC(y + years, m - 1, d);
}

/** Share of the award kept by someone who resigns (Art. 85). */
function resignationShare(years: number): number {
  if (years < 2) return 0;
  if (years <= 5) return 1 / 3;
  return years < 10 ? 2 / 3 : 1;
}

export function endOfService(input: { wage: number; hireDate: string; lastDay: string; reason: Reason }) {
  const { wage, hireDate, lastDay, reason } = input;
  if (!(wage > 0) || Number.isNaN(time(hireDate)) || Number.isNaN(time(lastDay)) || lastDay < hireDate) return null;

  // Service runs up to the end of the last working day.
  const end = time(addDays(lastDay, 1));
  let fullYears = 0;
  while (anniversary(hireDate, fullYears + 1) <= end) fullYears++;
  const from = anniversary(hireDate, fullYears);
  const days = Math.round((end - from) / DAY);
  const years = fullYears + (end - from) / (anniversary(hireDate, fullYears + 1) - from);

  const firstPart = Math.min(years, 5) * (wage / 2);
  const laterPart = Math.max(years - 5, 0) * wage;
  const full = firstPart + laterPart;
  const share = reason === "misconduct" ? 0 : reason === "resigned" ? resignationShare(years) : 1;

  return { years, fullYears, days, firstPart, laterPart, full, share, payable: full * share };
}

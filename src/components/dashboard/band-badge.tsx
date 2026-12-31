"use client";

import { useTranslations } from "next-intl";
import type { Band } from "@/lib/nitaqat/nitaqatCalculator";

export const BAND_COLORS: Record<Band, string> = {
  red: "#dc2626",
  lowGreen: "#65a30d",
  mediumGreen: "#16a34a",
  highGreen: "#047857",
  platinum: "#64748b",
};

export function BandBadge({ band }: { band: Band }) {
  const t = useTranslations("bands");
  return (
    <span
      className="inline-block rounded-full px-3 py-1 text-sm font-semibold text-white"
      style={{ backgroundColor: BAND_COLORS[band] }}
    >
      {t(band)}
    </span>
  );
}

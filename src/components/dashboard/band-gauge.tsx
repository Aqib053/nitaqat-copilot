"use client";

import { useTranslations } from "next-intl";
import { BANDS, type thresholds } from "@/lib/nitaqat/nitaqatCalculator";
import { BAND_COLORS } from "./band-badge";

/** Band segments with a marker at the current ratio. Mirrors in RTL. */
export function BandGauge({
  ratio,
  minimums,
}: {
  ratio: number;
  minimums: ReturnType<typeof thresholds>;
}) {
  const t = useTranslations();
  const max = minimums.platinum * 1.2;
  const edges = [0, ...Object.values(minimums), max];

  return (
    <div role="img" aria-label={t("gauge")} className="relative py-1">
      <div className="flex h-2 overflow-hidden rounded-full">
        {BANDS.map((band, i) => (
          <span key={band} style={{ flexGrow: edges[i + 1] - edges[i], backgroundColor: BAND_COLORS[band] }} />
        ))}
      </div>
      <span
        className="absolute top-0 h-4 w-1 rounded-full bg-foreground transition-all duration-700 ease-out"
        style={{ insetInlineStart: `calc(${Math.min(ratio / max, 1) * 100}% - 2px)` }}
      />
    </div>
  );
}

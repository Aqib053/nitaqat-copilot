"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ForecastPoint, thresholds } from "@/lib/nitaqat/nitaqatCalculator";
import { BAND_COLORS } from "./band-badge";

export function ForecastChart({
  points,
  minimums,
}: {
  points: ForecastPoint[];
  minimums: ReturnType<typeof thresholds>;
}) {
  const t = useTranslations("chart");
  const rtl = useLocale() === "ar";
  const data = points.map((p) => ({
    date: p.date.slice(5),
    rolling: Number(p.rolling.ratio.toFixed(2)),
    instant: Number(p.instant.ratio.toFixed(2)),
  }));
  const max = Math.ceil(Math.max(minimums.platinum, ...data.map((d) => Math.max(d.rolling, d.instant))) + 2);

  return (
    // The SVG stays LTR; the axes are mirrored for Arabic.
    <div dir="ltr" className="h-80 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="date" reversed={rtl} minTickGap={24} stroke="var(--muted-foreground)" />
          <YAxis orientation={rtl ? "right" : "left"} domain={[0, max]} unit="%" width={48} stroke="var(--muted-foreground)" />
          <Tooltip contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", borderRadius: 8 }} />
          <Legend />
          {(Object.keys(minimums) as (keyof typeof minimums)[]).map((band) => (
            <ReferenceLine key={band} y={minimums[band]} stroke={BAND_COLORS[band]} strokeDasharray="6 4" />
          ))}
          <Line dataKey="rolling" name={t("rolling")} stroke="var(--primary)" strokeWidth={3} dot={false} isAnimationActive="auto" />
          <Line dataKey="instant" name={t("instant")} stroke="#94a3b8" dot={false} isAnimationActive="auto" type="stepAfter" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

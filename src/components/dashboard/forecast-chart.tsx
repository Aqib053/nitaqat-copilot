"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  CartesianGrid,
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
import { formatDate } from "./format-date";

export function ForecastChart({
  points,
  minimums,
}: {
  points: ForecastPoint[];
  minimums: ReturnType<typeof thresholds>;
}) {
  const t = useTranslations("chart");
  const bands = useTranslations("bands");
  const locale = useLocale();
  const rtl = locale === "ar";
  const bandNames = Object.keys(minimums) as (keyof typeof minimums)[];
  const data = points.map((p) => ({
    date: p.date,
    rolling: Number(p.rolling.ratio.toFixed(2)),
    instant: Number(p.instant.ratio.toFixed(2)),
  }));
  const top = Math.max(minimums.platinum, ...data.map((d) => Math.max(d.rolling, d.instant)));
  const max = Math.ceil((top + 1) / 5) * 5;
  const ticks = Array.from({ length: max / 5 + 1 }, (_, i) => i * 5);
  const short = (date: string) => formatDate(date, locale, { day: "numeric", month: "short" });

  return (
    <div className="space-y-3">
      {/* The SVG stays LTR; the axes are mirrored for Arabic. */}
      <div dir="ltr" className="h-80 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="date" tickFormatter={short} reversed={rtl} minTickGap={24} tickLine={false} tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
          <YAxis orientation={rtl ? "right" : "left"} domain={[0, max]} ticks={ticks} unit="%" width={44} axisLine={false} tickLine={false} tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
          <Tooltip
            labelFormatter={(date) => formatDate(String(date), locale)}
            formatter={(value) => `${value}%`}
            contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", borderRadius: 6 }}
          />
          {bandNames.map((band) => (
            <ReferenceLine key={band} y={minimums[band]} stroke={BAND_COLORS[band]} strokeDasharray="6 4" />
          ))}
          <Line dataKey="rolling" name={t("rolling")} stroke="var(--primary)" strokeWidth={3} dot={false} isAnimationActive="auto" />
          <Line dataKey="instant" name={t("instant")} stroke="#94a3b8" dot={false} isAnimationActive="auto" type="stepAfter" />
        </LineChart>
      </ResponsiveContainer>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 bg-primary" />
          {t("rolling")}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 bg-slate-400" />
          {t("instant")}
        </li>
        {bandNames.map((band) => (
          <li key={band} className="flex items-center gap-1.5">
            <span aria-hidden className="w-4 border-t-2 border-dashed" style={{ borderColor: BAND_COLORS[band] }} />
            {t("minimum", { band: bands(band), value: `\u2066${minimums[band].toFixed(2)}%\u2069` })}
          </li>
        ))}
      </ul>
    </div>
  );
}

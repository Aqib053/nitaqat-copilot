"use client";

import { useEffect, useRef, useState } from "react";

const DURATION = 500;

/** Counts from the previous value to the new one. */
export function AnimatedPercent({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    const from = current.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const p = still ? 1 : Math.min((now - start) / DURATION, 1);
      current.current = from + (value - from) * (1 - (1 - p) ** 3);
      setShown(current.current);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span dir="ltr">{shown.toFixed(2)}%</span>;
}

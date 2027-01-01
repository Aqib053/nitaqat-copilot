import { Check } from "lucide-react";

/** Numbered circles joined by a line. With `current`, earlier steps show as done. */
export function Stepper({ steps, current }: { steps: string[]; current?: number }) {
  return (
    <ol className="flex">
      {steps.map((step, i) => {
        const done = current !== undefined && i < current;
        const reached = current === undefined || i <= current;
        const line = "absolute top-4 h-px w-[calc(50%-1.25rem)]";
        return (
          <li
            key={step}
            aria-current={i === current ? "step" : undefined}
            className="relative flex flex-1 flex-col items-center gap-2 px-1 text-center"
          >
            {i > 0 && <span aria-hidden className={`${line} start-0 ${reached ? "bg-primary" : "bg-border"}`} />}
            {i < steps.length - 1 && <span aria-hidden className={`${line} end-0 ${done || current === undefined ? "bg-primary" : "bg-border"}`} />}
            <span
              className={`grid size-8 place-items-center rounded-full border text-sm font-semibold ${
                done ? "border-primary bg-primary text-primary-foreground" : reached ? "border-primary text-primary" : "text-muted-foreground"
              }`}
            >
              {done ? <Check aria-hidden className="size-4" /> : i + 1}
            </span>
            <span className={`text-xs sm:text-sm ${reached ? "font-medium" : "text-muted-foreground"}`}>{step}</span>
          </li>
        );
      })}
    </ol>
  );
}

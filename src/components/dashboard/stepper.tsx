import { Check } from "lucide-react";

/** Numbered steps. With `current`, earlier steps show as done. */
export function Stepper({ steps, current }: { steps: string[]; current?: number }) {
  return (
    <ol className="flex flex-col gap-2 sm:flex-row">
      {steps.map((step, i) => {
        const done = current !== undefined && i < current;
        const active = current === undefined || i === current;
        return (
          <li
            key={step}
            aria-current={i === current ? "step" : undefined}
            className={`flex flex-1 items-center gap-3 rounded-sm border border-b-4 bg-card px-4 py-3 text-sm ${active || done ? "border-b-primary" : "text-muted-foreground"}`}
          >
            <span className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold ${active || done ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
              {done ? <Check aria-hidden className="size-4" /> : i + 1}
            </span>
            <span className="font-medium">{step}</span>
          </li>
        );
      })}
    </ol>
  );
}

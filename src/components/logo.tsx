import { useLocale } from "next-intl";

/** Shield with an N inside the Arabic letter nun. Same drawing as app/icon.svg. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={className}>
      <path d="M50 4L90 16V50C90 74 72 88 50 96C28 88 10 74 10 50V16Z" fill="#0a4d33" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M26 48C24 82 76 82 74 48" stroke="#fff" strokeWidth="7" />
        <path d="M40 52V30L60 52V30" stroke="#c2a14d" strokeWidth="6" />
      </g>
    </svg>
  );
}

const NAMES = { en: "Nitaqat Copilot", ar: "مساعد نطاقات" };

/** Name in the page's language, with the other language beneath it. */
export function Wordmark({ className = "" }: { className?: string }) {
  const locale = useLocale() === "ar" ? "ar" : "en";
  const other = locale === "ar" ? "en" : "ar";

  return (
    <span className={`flex flex-col items-start gap-1.5 border-s ps-3 whitespace-nowrap ${className}`}>
      <span className="text-base leading-none font-bold tracking-tight">{NAMES[locale]}</span>
      <span lang={other} className="text-xs leading-none font-medium text-muted-foreground">
        {NAMES[other]}
      </span>
    </span>
  );
}

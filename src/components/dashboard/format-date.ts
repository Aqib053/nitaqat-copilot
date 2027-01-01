/** ISO date to "1 Jul 2027". Arabic stays on the Gregorian calendar with Latin digits. */
export function formatDate(iso: string, locale: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  const tag = locale === "ar" ? "ar-u-ca-gregory-nu-latn" : "en-GB";
  return new Intl.DateTimeFormat(tag, { ...options, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

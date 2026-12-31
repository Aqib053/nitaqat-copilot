import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ar", "en"],
  defaultLocale: "ar",
  // Arabic is primary: do not switch on the browser's Accept-Language.
  localeDetection: false,
});

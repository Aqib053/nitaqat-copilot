import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  // English by default, whatever the browser's Accept-Language says.
  localeDetection: false,
});

"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRosterStatus } from "@/lib/roster/store";

/** Holds pages back until the saved roster arrives, so demo figures never flash in its place. */
export function RosterGate({ children }: { children: React.ReactNode }) {
  const t = useTranslations("roster");
  const { loading, failed } = useRosterStatus();

  if (loading) {
    return (
      <p role="status" className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <LoaderCircle aria-hidden className="size-5 animate-spin" />
        {t("loading")}
      </p>
    );
  }

  return (
    <>
      {failed && (
        <p role="alert" className="mt-4 rounded-sm border border-destructive p-3 text-sm text-destructive">
          {t("loadFailed")}
        </p>
      )}
      {children}
    </>
  );
}

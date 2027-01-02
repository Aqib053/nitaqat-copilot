import { RosterGate } from "@/components/dashboard/roster-gate";
import { SiteFooter } from "@/components/dashboard/site-footer";
import { SiteHeader } from "@/components/dashboard/site-header";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="w-full flex-1 px-4 pb-8 md:px-6">
        <RosterGate>{children}</RosterGate>
      </main>
      <SiteFooter />
    </div>
  );
}

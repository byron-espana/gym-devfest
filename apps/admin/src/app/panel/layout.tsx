import { Suspense, type ReactNode } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { PanelTrace } from "@/components/layout/panel-trace";
import { SidebarSkeleton } from "@/components/layout/sidebar-skeleton";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { getProfile } from "@/lib/profile";

async function SidebarLoader() {
  const profile = await getProfile();
  return <AppSidebar profile={profile} />;
}

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <PanelTrace />
      <Suspense fallback={<SidebarSkeleton />}>
        <SidebarLoader />
      </Suspense>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
        </header>
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-8">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

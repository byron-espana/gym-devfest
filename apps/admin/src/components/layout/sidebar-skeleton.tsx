import { Sidebar, SidebarContent, SidebarHeader } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

const WIDTHS = ["w-24", "w-20", "w-16", "w-28"];

/** Esqueleto fijo (sin Math.random) para que el shell se pueda prerenderizar. */
export function SidebarSkeleton() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 p-2">
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="h-4 w-28" />
        </div>
      </SidebarHeader>
      <SidebarContent className="gap-1 px-4 pt-2">
        {WIDTHS.map((width) => (
          <div key={width} className="flex h-8 items-center gap-2">
            <Skeleton className="size-4 rounded-md" />
            <Skeleton className={`h-4 ${width}`} />
          </div>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}

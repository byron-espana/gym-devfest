import { Badge } from "@/components/ui/badge";
import { STATUS } from "@/lib/subscriptions";
import type { SubscriptionStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: SubscriptionStatus }) {
  const { label, icon: Icon, className } = STATUS[status];
  return (
    <Badge variant="outline" className={className}>
      <Icon data-icon="inline-start" />
      {label}
    </Badge>
  );
}

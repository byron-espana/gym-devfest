"use client";

import { useTransition } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { formatUsd } from "@mensualia/shared";
import { setPlanActive } from "@/app/panel/plans/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { INTERVALS, intervalLabel } from "@/lib/plans";
import type { Plan } from "@/lib/types";
import { PlanDialog } from "./plan-dialog";

export function PlanCard({ plan, canEdit }: { plan: Plan; canEdit: boolean }) {
  const [pending, startTransition] = useTransition();

  const toggle = (active: boolean) =>
    startTransition(async () => {
      const result = await setPlanActive(plan.id, active);
      if (result.error) toast.error(result.error);
      else toast.success(active ? "Plan activado" : "Plan desactivado");
    });

  return (
    <Card className={plan.active ? "h-full" : "h-full opacity-60"}>
      <CardHeader>
        <CardTitle>{plan.name}</CardTitle>
        <CardDescription>{plan.description || "Sin descripción"}</CardDescription>
        <CardAction>
          <Badge variant={plan.active ? "secondary" : "outline"}>
            {plan.active ? INTERVALS[String(plan.intervalMonths)] : "Inactivo"}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex-1 space-y-1">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {formatUsd(plan.priceCents)}
          </span>
          <span className="text-sm text-muted-foreground">{intervalLabel(plan.intervalMonths)}</span>
        </div>
        <p className="text-xs text-muted-foreground tabular-nums">
          Base {formatUsd(plan.baseCents)} · IVA {formatUsd(plan.vatCents)}
        </p>
      </CardContent>
      {canEdit && (
        <CardFooter className="justify-between border-t">
          <div className="flex items-center gap-2">
            <Switch
              id={`active-${plan.id}`}
              checked={plan.active}
              disabled={pending}
              onCheckedChange={toggle}
            />
            <Label htmlFor={`active-${plan.id}`} className="text-sm font-normal">
              Disponible
            </Label>
          </div>
          <PlanDialog
            plan={plan}
            trigger={
              <Button variant="ghost" size="sm">
                <Pencil />
                Editar
              </Button>
            }
          />
        </CardFooter>
      )}
    </Card>
  );
}

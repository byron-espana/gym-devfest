"use client";

import { useActionState, useState, useTransition } from "react";
import { AlertCircle } from "lucide-react";
import { formatUsd } from "@mensualia/shared";
import { createSubscription } from "@/app/panel/subscriptions/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { intervalLabel } from "@/lib/plans";
import type { FormState, Plan } from "@/lib/types";

/** Suscribe al socio a un plan activo. Queda pendiente hasta el primer pago y abre su detalle. */
export function SubscribeForm({ memberId, plans }: { memberId: string; plans: Plan[] }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createSubscription.bind(null, memberId),
    {},
  );
  const [, startTransition] = useTransition();
  const [planId, setPlanId] = useState(plans[0]?.id ?? "");
  const items = Object.fromEntries(
    plans.map((plan) => [
      plan.id,
      `${plan.name} · ${formatUsd(plan.priceCents)} ${intervalLabel(plan.intervalMonths)}`,
    ]),
  );

  return (
    <form
      className="flex flex-col gap-4"
      // method="post": si se envía antes de que cargue el JS, el navegador no pone los campos en la URL.
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
    >
      {state.error && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field className="flex-1">
          <FieldLabel htmlFor="planId">Plan</FieldLabel>
          <Select
            name="planId"
            value={planId}
            onValueChange={(value) => setPlanId(String(value))}
            items={items}
          >
            <SelectTrigger id="planId" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {plans.map((plan) => (
                <SelectItem key={plan.id} value={plan.id}>
                  {items[plan.id]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Button type="submit" disabled={pending || !planId}>
          {pending ? "Suscribiendo…" : "Suscribir"}
        </Button>
      </div>
    </form>
  );
}

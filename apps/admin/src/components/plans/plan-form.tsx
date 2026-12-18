"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { formatUsd, parseUsdToCents, splitVat } from "@mensualia/shared";
import { savePlan } from "@/app/panel/plans/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { INTERVALS } from "@/lib/plans";
import type { FormState, Plan } from "@/lib/types";

function centsToInput(cents: number) {
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function PlanForm({ plan, onSaved }: { plan?: Plan; onSaved: () => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    savePlan.bind(null, plan?.id ?? null),
    {},
  );
  const [, startTransition] = useTransition();
  const [price, setPrice] = useState(plan ? centsToInput(plan.priceCents) : "");
  const cents = parseUsdToCents(price);
  const split = cents && cents > 0 ? splitVat(cents) : null;
  const error = (field: string) =>
    state.fieldErrors?.[field] ? [{ message: state.fieldErrors[field] }] : undefined;

  useEffect(() => {
    if (state.ok) {
      toast.success(plan ? "Plan actualizado" : "Plan creado");
      onSaved();
    }
  }, [state, plan, onSaved]);

  return (
    <form
      // method="post": si se envía antes de que cargue el JS, el navegador no pone los campos en la URL.
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
    >
      <FieldGroup>
        {state.error && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}
        <Field data-invalid={!!error("name")}>
          <FieldLabel htmlFor="name">Nombre</FieldLabel>
          <Input id="name" name="name" defaultValue={plan?.name} placeholder="Mensual" required />
          <FieldError errors={error("name")} />
        </Field>
        <Field>
          <FieldLabel htmlFor="description">Qué incluye</FieldLabel>
          <Textarea
            id="description"
            name="description"
            defaultValue={plan?.description}
            placeholder="Acceso ilimitado a la sala de máquinas"
            rows={2}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!error("priceCents")}>
            <FieldLabel htmlFor="price">Precio final (con IVA)</FieldLabel>
            <Input
              id="price"
              name="price"
              inputMode="decimal"
              placeholder="35,00"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              aria-invalid={!!error("priceCents")}
              required
            />
            <FieldDescription>
              {split
                ? `Base ${formatUsd(split.base)} + IVA 15 % ${formatUsd(split.vat)}`
                : "El sistema separa la base y el IVA del 15 %."}
            </FieldDescription>
            {split && !split.exact && (
              <p className="text-xs text-amber-700 dark:text-amber-500">
                Con este precio el IVA no sale exacto de la base (difiere en un centavo). Confirma
                con tu contador antes de facturar.
              </p>
            )}
            <FieldError errors={error("priceCents")} />
          </Field>
          <Field>
            <FieldLabel htmlFor="intervalMonths">Se cobra</FieldLabel>
            <Select
              name="intervalMonths"
              defaultValue={String(plan?.intervalMonths ?? 1)}
              items={INTERVALS}
            >
              <SelectTrigger id="intervalMonths" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(INTERVALS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? "Guardando…" : plan ? "Guardar cambios" : "Crear plan"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

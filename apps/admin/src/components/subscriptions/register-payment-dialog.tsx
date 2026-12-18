"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { AlertCircle, Banknote } from "lucide-react";
import { toast } from "sonner";
import { formatUsd } from "@mensualia/shared";
import { registerPayment } from "@/app/panel/subscriptions/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FormState, SubscriptionDetail } from "@/lib/types";
import { newUuid } from "@/lib/uuid";

const METHODS = { CASH: "Efectivo", TRANSFER: "Transferencia" };

function PaymentForm({
  subscription,
  today,
  onSaved,
}: {
  subscription: SubscriptionDetail;
  today: string;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    registerPayment.bind(null, subscription.id),
    {},
  );
  const [, startTransition] = useTransition();
  const error = (field: string) =>
    state.fieldErrors?.[field] ? [{ message: state.fieldErrors[field] }] : undefined;
  // Una clave por pago: un doble clic o un reintento con los mismos datos no cobran dos veces.
  // Si la persona cambia los datos, es otro pago y lleva otra clave.
  const [idempotencyKey, setIdempotencyKey] = useState(newUuid);
  const renewKey = () => setIdempotencyKey(newUuid());
  const [method, setMethod] = useState("CASH");

  useEffect(() => {
    if (state.ok) {
      toast.success("Pago registrado");
      onSaved();
    }
  }, [state, onSaved]);

  return (
    <form
      onChange={renewKey}
      // method="post": si se envía antes de que cargue el JS, el navegador no pone los campos en la URL.
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
    >
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="amountCents" value={subscription.priceCents} />
      <input type="hidden" name="memberId" value={subscription.member.id} />
      <FieldGroup>
        {state.error && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}
        <div className="rounded-lg border bg-muted/40 p-4">
          <p className="text-sm text-muted-foreground">Monto a registrar</p>
          <p className="text-2xl font-semibold tabular-nums">{formatUsd(subscription.priceCents)}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {subscription.plan.name} · Base {formatUsd(subscription.baseCents)} · IVA{" "}
            {formatUsd(subscription.vatCents)}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="method">Forma de pago</FieldLabel>
            <Select
              name="method"
              value={method}
              onValueChange={(value) => {
                setMethod(String(value));
                renewKey();
              }}
              items={METHODS}
            >
              <SelectTrigger id="method" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(METHODS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field data-invalid={!!error("paidOn")}>
            <FieldLabel htmlFor="paidOn">Fecha del pago</FieldLabel>
            <Input id="paidOn" name="paidOn" type="date" defaultValue={today} max={today} required />
            <FieldDescription>Hasta 31 días atrás.</FieldDescription>
            <FieldError errors={error("paidOn")} />
          </Field>
        </div>
        {method === "TRANSFER" && (
          <Field data-invalid={!!error("reference")}>
            <FieldLabel htmlFor="reference">Número de comprobante</FieldLabel>
            <Input id="reference" name="reference" placeholder="TRF-123456" required maxLength={100} />
            <FieldDescription>Para encontrar la transferencia en el estado de cuenta.</FieldDescription>
            <FieldError errors={error("reference")} />
          </Field>
        )}
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? "Registrando…" : "Registrar pago"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

export function RegisterPaymentDialog({
  subscription,
  today,
}: {
  subscription: SubscriptionDetail;
  today: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Banknote />
        Registrar pago
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar pago</DialogTitle>
          <DialogDescription>
            Pago en recepción de {subscription.member.firstName} {subscription.member.lastName}.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <PaymentForm subscription={subscription} today={today} onSaved={() => setOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

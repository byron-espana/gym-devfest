"use client";

import { useActionState, useEffect, useTransition } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { nationalPhone } from "@/lib/format";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FormState, Member } from "@/lib/types";

const DOCUMENT_TYPES = { CEDULA: "Cédula", PASSPORT: "Pasaporte" };

export function MemberForm({
  action,
  member,
  submitLabel,
  successMessage = "Cambios guardados",
  onSaved,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  member?: Member;
  submitLabel: string;
  successMessage?: string;
  onSaved?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [, startTransition] = useTransition();
  const error = (field: string) =>
    state.fieldErrors?.[field] ? [{ message: state.fieldErrors[field] }] : undefined;

  useEffect(() => {
    if (state.ok) {
      toast.success(successMessage);
      onSaved?.();
    }
  }, [state, onSaved, successMessage]);

  return (
    <form
      // onSubmit en lugar de action: así React no limpia los campos cuando hay errores.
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!error("firstName")}>
            <FieldLabel htmlFor="firstName">Nombres</FieldLabel>
            <Input id="firstName" name="firstName" defaultValue={member?.firstName} required />
            <FieldError errors={error("firstName")} />
          </Field>
          <Field data-invalid={!!error("lastName")}>
            <FieldLabel htmlFor="lastName">Apellidos</FieldLabel>
            <Input id="lastName" name="lastName" defaultValue={member?.lastName} required />
            <FieldError errors={error("lastName")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <Field>
            <FieldLabel htmlFor="documentType">Documento</FieldLabel>
            <Select
              name="documentType"
              defaultValue={member?.documentType ?? "CEDULA"}
              items={DOCUMENT_TYPES}
            >
              <SelectTrigger id="documentType" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(DOCUMENT_TYPES).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field data-invalid={!!error("documentId")}>
            <FieldLabel htmlFor="documentId">Número</FieldLabel>
            <Input
              id="documentId"
              name="documentId"
              defaultValue={member?.documentId}
              aria-invalid={!!error("documentId")}
              required
            />
            <FieldError errors={error("documentId")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!error("phone")}>
            <FieldLabel htmlFor="phone">WhatsApp</FieldLabel>
            {/* El +593 va fijo: por ahora solo celulares de Ecuador, lo mismo que valida la API. */}
            <InputGroup>
              <InputGroupAddon>
                <InputGroupText>
                  <span aria-hidden>🇪🇨</span>
                  <span>+593</span>
                </InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                placeholder="99 123 4567"
                defaultValue={member ? nationalPhone(member.phone) : undefined}
                aria-invalid={!!error("phone")}
                aria-describedby="phone-help"
                required
              />
            </InputGroup>
            <FieldDescription id="phone-help">Celular de Ecuador, sin el 0 inicial.</FieldDescription>
            <FieldError errors={error("phone")} />
          </Field>
          <Field data-invalid={!!error("email")}>
            <FieldLabel htmlFor="email">Correo</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={member?.email}
              aria-invalid={!!error("email")}
              required
            />
            <FieldError errors={error("email")} />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? "Guardando…" : submitLabel}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

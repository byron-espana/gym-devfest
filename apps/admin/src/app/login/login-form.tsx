"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { FormState } from "@/lib/types";
import { panelWasShown } from "@/lib/panel-trace";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  const [, startTransition] = useTransition();
  const passwordRef = useRef<HTMLInputElement>(null);

  // Si se llegó al login sin recargar (sesión vencida, cierre de sesión), Next aún guarda
  // ocultas en la página las pantallas anteriores con sus datos. Una recarga las descarta.
  useEffect(() => {
    if (panelWasShown()) window.location.reload();
  }, []);

  // Si falla, el correo se queda: solo se borra la contraseña y el cursor vuelve a ella.
  useEffect(() => {
    if (state.error && passwordRef.current) {
      passwordRef.current.value = "";
      passwordRef.current.focus();
    }
  }, [state]);

  return (
    <form
      // onSubmit en lugar de action: con action, React vacía todos los campos al terminar.
      // method="post": si se envía antes de que cargue el JS, el navegador no pone los campos en la URL.
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => action(formData));
      }}
    >
      <FieldGroup>
        {state.error && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}
        <Field>
          <FieldLabel htmlFor="email">Correo</FieldLabel>
          <Input id="email" name="email" type="email" autoComplete="email" required autoFocus />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">Contraseña</FieldLabel>
          <Input
            ref={passwordRef}
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </Field>
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Ingresando…" : "Ingresar"}
        </Button>
      </FieldGroup>
    </form>
  );
}

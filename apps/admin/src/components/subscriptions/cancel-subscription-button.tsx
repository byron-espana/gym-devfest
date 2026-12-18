"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { cancelSubscription } from "@/app/panel/subscriptions/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export function CancelSubscriptionButton({
  id,
  memberId,
  memberName,
  paidUntil,
}: {
  id: string;
  memberId: string;
  memberName: string;
  /** Fecha hasta la que tiene pagado, ya formateada; null si no tiene un periodo vigente. */
  paidUntil: string | null;
}) {
  const [pending, startTransition] = useTransition();

  const confirm = () =>
    startTransition(async () => {
      const result = await cancelSubscription(id, memberId);
      if (result.error) toast.error(result.error);
      else toast.success("Suscripción cancelada");
    });

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" disabled={pending} />}>
        Cancelar suscripción
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Cancelar la suscripción de {memberName}?</AlertDialogTitle>
          <AlertDialogDescription>
            {paidUntil
              ? `Seguirá al día hasta el ${paidUntil}, que es lo que tiene pagado, y después no se renovará. Hasta esa fecha puedes deshacer la cancelación.`
              : "No tiene un periodo pagado vigente: queda cancelada hoy. Los pagos registrados se conservan."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Volver</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={confirm}>
            Sí, cancelar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

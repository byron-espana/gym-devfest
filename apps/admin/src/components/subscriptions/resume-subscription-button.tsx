"use client";

import { useTransition } from "react";
import { Undo2 } from "lucide-react";
import { toast } from "sonner";
import { resumeSubscription } from "@/app/panel/subscriptions/actions";
import { Button } from "@/components/ui/button";

export function ResumeSubscriptionButton({ id, memberId }: { id: string; memberId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await resumeSubscription(id, memberId);
          if (result.error) toast.error(result.error);
          else toast.success("Cancelación deshecha: la suscripción vuelve a renovarse");
        })
      }
    >
      <Undo2 />
      Deshacer cancelación
    </Button>
  );
}

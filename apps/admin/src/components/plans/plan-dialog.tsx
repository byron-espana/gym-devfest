"use client";

import { useState, type ReactElement } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Plan } from "@/lib/types";
import { PlanForm } from "./plan-form";

export function PlanDialog({ plan, trigger }: { plan?: Plan; trigger: ReactElement }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{plan ? "Editar plan" : "Nuevo plan"}</DialogTitle>
          <DialogDescription>
            {plan
              ? "El nuevo precio aplica a las suscripciones nuevas. Las actuales conservan el suyo."
              : "Lo que verán tus socios al suscribirse."}
          </DialogDescription>
        </DialogHeader>
        {open && <PlanForm plan={plan} onSaved={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

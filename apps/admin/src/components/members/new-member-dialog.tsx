"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { createMember } from "@/app/panel/members/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { MemberForm } from "./member-form";

export function NewMemberDialog({ label }: { label: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus />
        Nuevo {label}
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nuevo {label}</DialogTitle>
          <DialogDescription>
            Sus datos de contacto y su documento de identidad.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <MemberForm
            action={createMember}
            submitLabel="Crear"
            successMessage={`${label[0].toUpperCase()}${label.slice(1)} creado`}
            onSaved={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

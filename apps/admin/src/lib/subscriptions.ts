import { CircleCheck, CircleDashed, CircleSlash, CircleAlert, type LucideIcon } from "lucide-react";
import type { SubscriptionStatus } from "./types";

/** Estado = color de estado reservado + ícono + texto. Nunca solo color. */
export const STATUS: Record<
  SubscriptionStatus,
  { label: string; icon: LucideIcon; className: string }
> = {
  ACTIVE: {
    label: "Al día",
    icon: CircleCheck,
    className: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300",
  },
  PAST_DUE: {
    label: "Vencida",
    icon: CircleAlert,
    className: "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300",
  },
  PENDING: {
    label: "Pendiente de pago",
    icon: CircleDashed,
    className: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300",
  },
  CANCELED: {
    label: "Cancelada",
    icon: CircleSlash,
    className: "border-border bg-muted text-muted-foreground",
  },
};

export const PAYMENT_METHOD = { CASH: "Efectivo", TRANSFER: "Transferencia" };

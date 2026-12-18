"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { toFormState } from "@/lib/forms";
import type { FormState, SubscriptionDetail } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,100}$/;

function refresh(subscriptionId?: string, memberId?: string) {
  revalidatePath("/panel");
  revalidatePath("/panel/subscriptions");
  if (subscriptionId) revalidatePath(`/panel/subscriptions/${subscriptionId}`);
  if (memberId) revalidatePath(`/panel/members/${memberId}`);
}

export async function createSubscription(
  memberId: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const planId = String(formData.get("planId") ?? "");
  if (!UUID.test(memberId) || !UUID.test(planId)) {
    return { error: "Elige un plan." };
  }
  let created: SubscriptionDetail;
  try {
    created = await api<SubscriptionDetail>("/subscriptions", {
      method: "POST",
      body: JSON.stringify({ memberId, planId }),
    });
  } catch (error) {
    return toFormState(error);
  }
  refresh(created.id, memberId);
  // Al detalle, donde se registra el primer pago.
  redirect(`/panel/subscriptions/${created.id}`);
}

/**
 * Registra un pago de recepción. La clave de idempotencia la genera el diálogo al abrirse:
 * si la persona hace doble clic o reintenta, la API no registra el pago dos veces.
 */
export async function registerPayment(
  subscriptionId: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const idempotencyKey = String(formData.get("idempotencyKey") ?? "");
  if (!UUID.test(subscriptionId) || !IDEMPOTENCY_KEY.test(idempotencyKey)) {
    return { error: "No pudimos registrar el pago. Cierra el diálogo y vuelve a intentar." };
  }
  const paidOn = String(formData.get("paidOn") ?? "");
  try {
    await api<SubscriptionDetail>(`/subscriptions/${subscriptionId}/payments`, {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({
        amountCents: Number(formData.get("amountCents")),
        method: String(formData.get("method") ?? "CASH"),
        reference: String(formData.get("reference") ?? ""),
        ...(paidOn ? { paidOn } : {}),
      }),
    });
  } catch (error) {
    return toFormState(error);
  }
  refresh(subscriptionId, String(formData.get("memberId") ?? "") || undefined);
  return { ok: true };
}

export async function cancelSubscription(subscriptionId: string, memberId: string): Promise<FormState> {
  if (!UUID.test(subscriptionId) || !UUID.test(memberId)) {
    return { error: "La suscripción no existe." };
  }
  try {
    await api<SubscriptionDetail>(`/subscriptions/${subscriptionId}/cancel`, { method: "POST" });
  } catch (error) {
    return toFormState(error);
  }
  refresh(subscriptionId, memberId);
  return { ok: true };
}

export async function resumeSubscription(subscriptionId: string, memberId: string): Promise<FormState> {
  if (!UUID.test(subscriptionId) || !UUID.test(memberId)) {
    return { error: "La suscripción no existe." };
  }
  try {
    await api<SubscriptionDetail>(`/subscriptions/${subscriptionId}/resume`, { method: "POST" });
  } catch (error) {
    return toFormState(error);
  }
  refresh(subscriptionId, memberId);
  return { ok: true };
}
